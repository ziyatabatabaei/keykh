<?php
/**
 * Phase 4 Growth, Wallet, SMS Credit Packs, Service Passport & Walk-In Queue REST API.
 * Registered independently of class-kk-rest-api.php to keep modules modular.
 * Enforces KK_Security::get_actor_context() (WP session OR trusted Next.js BFF proxy)
 * and KK_Security::get_actor_tenant_role() (direct owner, kk_tenant_memberships, brand parent owner).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Growth_API {

	private const NAMESPACE = 'kk/v1';

	/** @var array<string, array{title: string, credits: int, price_toman: int}> */
	private const SMS_PACKS = [
		'sms-500'  => [ 'title' => 'بسته پایه ۵۰۰ پیامک', 'credits' => 500, 'price_toman' => 240000 ],
		'sms-1500' => [ 'title' => 'بسته رشد ۱۵۰۰ پیامک', 'credits' => 1500, 'price_toman' => 640000 ],
		'sms-5000' => [ 'title' => 'بسته حرفه‌ای ۵۰۰۰ پیامک', 'credits' => 5000, 'price_toman' => 1850000 ],
	];

	public static function init(): void {
		add_action( 'rest_api_init', [ __CLASS__, 'register_routes' ] );
	}

	public static function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/growth-snapshot',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ __CLASS__, 'get_growth_snapshot' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/wallet',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ __CLASS__, 'get_customer_wallet' ],
				'permission_callback' => [ __CLASS__, 'require_authenticated' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/wallet/adjust',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'adjust_customer_wallet' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/sms-credits/purchase',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'purchase_sms_credits' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/waitlist/auto-fill',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ __CLASS__, 'get_waitlist_auto_fill' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/waitlist/(?P<wlId>[a-zA-Z0-9_-]+)/leave',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'leave_waitlist' ],
				'permission_callback' => [ __CLASS__, 'require_authenticated' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/passport',
			[
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => [ __CLASS__, 'save_service_passport' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/delay-cascade',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'trigger_delay_cascade' ],
				'permission_callback' => [ __CLASS__, 'require_appointments_operator' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/appointments/(?P<apptId>[a-zA-Z0-9_-]+)/check-in',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'check_in_appointment' ],
				'permission_callback' => [ __CLASS__, 'require_appointments_operator' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/walk-in-queue',
			[
				[
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => [ __CLASS__, 'get_walk_in_queue' ],
					'permission_callback' => [ __CLASS__, 'require_appointments_operator' ],
				],
				[
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => [ __CLASS__, 'mutate_walk_in_queue' ],
					'permission_callback' => [ __CLASS__, 'require_appointments_operator' ],
				],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/walk-in-queue/public',
			[
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => [ __CLASS__, 'get_public_walk_in_queue' ],
				'permission_callback' => '__return_true',
			]
		);
	}

	/**
	 * Resolve authenticated actor via WP session OR verified Next.js BFF headers.
	 *
	 * @return array{authenticated: bool, user_id: string, role: string}
	 */
	private static function get_actor( WP_REST_Request $request ): array {
		if ( class_exists( 'KK_Security' ) && method_exists( 'KK_Security', 'get_actor_context' ) ) {
			return KK_Security::get_actor_context( $request );
		}
		return [
			'authenticated' => false,
			'user_id'       => '',
			'role'          => '',
		];
	}

	/**
	 * Resolve tenant post ID from slug, raw ID, or `wp-tenant-{postId}` format.
	 */
	private static function resolve_tenant_post_id( string $raw_tenant_id ): int {
		$clean = sanitize_key( $raw_tenant_id );
		if ( '' === $clean ) {
			return 0;
		}
		if ( class_exists( 'KK_Booking_Engine' ) && method_exists( 'KK_Booking_Engine', 'resolve_tenant_post_id' ) ) {
			$pid = (int) KK_Booking_Engine::resolve_tenant_post_id( $clean );
			if ( $pid > 0 ) {
				return $pid;
			}
		}
		if ( 0 === strpos( $clean, 'wp-tenant-' ) ) {
			$pid = absint( substr( $clean, 10 ) );
			if ( $pid > 0 && 'kk_tenant' === get_post_type( $pid ) ) {
				return $pid;
			}
		}
		if ( ctype_digit( $clean ) ) {
			$pid = absint( $clean );
			if ( $pid > 0 && 'kk_tenant' === get_post_type( $pid ) ) {
				return $pid;
			}
		}
		$found = get_page_by_path( $clean, OBJECT, 'kk_tenant' );
		return $found instanceof WP_Post ? (int) $found->ID : 0;
	}

	private static function canonical_tenant_id( string $raw_tenant_id, int $tenant_post_id ): string {
		if ( $tenant_post_id > 0 ) {
			return 'wp-tenant-' . $tenant_post_id;
		}
		return sanitize_key( $raw_tenant_id );
	}

	/**
	 * Derive brand-root scope server-side for shared wallets & service passports.
	 * Never trusts client-supplied scopeTenantId.
	 */
	private static function resolve_brand_scope_id( string $canonical_id, int $tenant_post_id ): string {
		if ( $tenant_post_id <= 0 ) {
			return $canonical_id;
		}
		$parent_raw  = trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) );
		$link_status = sanitize_key( (string) get_post_meta( $tenant_post_id, '_kk_branch_link_status', true ) );
		if ( '' !== $parent_raw && 'approved' === $link_status ) {
			$parent_post_id = self::resolve_tenant_post_id( $parent_raw );
			if ( $parent_post_id > 0 && $parent_post_id !== $tenant_post_id ) {
				return 'wp-tenant-' . $parent_post_id;
			}
		}
		return $canonical_id;
	}

	/**
	 * Check whether a staff/manager membership carries a granular permission key.
	 */
	private static function membership_has_permission( array $actor, string $canonical_id, int $tenant_post_id, string $permission_key ): bool {
		if ( ! $actor['authenticated'] || '' === $actor['user_id'] ) {
			return false;
		}
		global $wpdb;
		$tbl  = $wpdb->prefix . 'kk_tenant_memberships';
		$json = $wpdb->get_var(
			$wpdb->prepare(
				"SELECT permissions_json FROM {$tbl} WHERE tenant_id IN (%s, %s) AND user_id = %s LIMIT 1",
				$canonical_id,
				(string) $tenant_post_id,
				$actor['user_id']
			)
		);
		if ( ! is_string( $json ) || '' === $json ) {
			return false;
		}
		$perms = json_decode( $json, true );
		if ( ! is_array( $perms ) ) {
			return false;
		}
		return in_array( '*', $perms, true ) || in_array( $permission_key, $perms, true );
	}

	public static function require_authenticated( WP_REST_Request $request ): bool|WP_Error {
		$actor = self::get_actor( $request );
		if ( ! $actor['authenticated'] ) {
			return new WP_Error( 'kk_unauthorized', 'لطفاً ابتدا وارد حساب کاربری شوید.', [ 'status' => 401 ] );
		}
		return true;
	}

	/**
	 * Strict tenant manager gate: platform admin, owner, parent-brand owner, or branch manager.
	 */
	public static function require_tenant_manager( WP_REST_Request $request ): bool|WP_Error {
		$actor = self::get_actor( $request );
		if ( ! $actor['authenticated'] ) {
			return new WP_Error( 'kk_unauthorized', 'لطفاً ابتدا وارد حساب کاربری شوید.', [ 'status' => 401 ] );
		}
		if ( class_exists( 'KK_Security' ) && KK_Security::can_manage_platform( $request ) ) {
			return true;
		}
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id > 0 && class_exists( 'KK_Security' ) ) {
			$role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
			if ( in_array( $role, [ 'admin', 'owner', 'manager' ], true ) ) {
				return true;
			}
		}
		return new WP_Error( 'kk_forbidden', 'شما دسترسی مدیریت این مجموعه را ندارید.', [ 'status' => 403 ] );
	}

	/**
	 * Operator gate for walk-in queue, check-in, and delay cascade:
	 * allows platform admin, owner, manager, OR staff with `action:manage_appointments`.
	 */
	public static function require_appointments_operator( WP_REST_Request $request ): bool|WP_Error {
		$mgr = self::require_tenant_manager( $request );
		if ( true === $mgr ) {
			return true;
		}
		$actor = self::get_actor( $request );
		if ( ! $actor['authenticated'] ) {
			return new WP_Error( 'kk_unauthorized', 'لطفاً ابتدا وارد حساب کاربری شوید.', [ 'status' => 401 ] );
		}
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id > 0 && class_exists( 'KK_Security' ) ) {
			$role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
			if ( 'staff' === $role ) {
				$canonical_id = self::canonical_tenant_id( $raw_id, $tenant_post_id );
				if ( self::membership_has_permission( $actor, $canonical_id, $tenant_post_id, 'action:manage_appointments' ) ) {
					return true;
				}
			}
		}
		return new WP_Error( 'kk_forbidden', 'شما مجوز مدیریت صف و نوبت‌های این مجموعه را ندارید.', [ 'status' => 403 ] );
	}

	/**
	 * Public privacy-safe growth summary for bootstrap (never returns phones, wallets, passports, or credits).
	 *
	 * @param array<int, array<string, mixed>> $tenants Serialized active tenants.
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_public_tenant_growth_summary( array $tenants ): array {
		$rows = [];
		foreach ( $tenants as $tenant ) {
			if ( ! is_array( $tenant ) || empty( $tenant['id'] ) ) {
				continue;
			}
			$tid       = sanitize_key( (string) $tenant['id'] );
			$nfc_stand = get_option( 'kk_nfc_stand_' . $tid, null );
			$branch_lb = isset( $tenant['branchLabel'] ) ? sanitize_text_field( (string) $tenant['branchLabel'] ) : '';
			if ( ! is_array( $nfc_stand ) && '' === $branch_lb ) {
				continue;
			}
			$item = [
				'tenantId'  => $tid,
				'updatedAt' => gmdate( 'c' ),
			];
			if ( '' !== $branch_lb ) {
				$item['branchLabel'] = $branch_lb;
			}
			if ( is_array( $nfc_stand ) ) {
				$item['nfcStand'] = [
					'enabled'        => ! empty( $nfc_stand['enabled'] ),
					'headline'       => sanitize_text_field( (string) ( $nfc_stand['headline'] ?? '' ) ),
					'subtitle'       => sanitize_text_field( (string) ( $nfc_stand['subtitle'] ?? '' ) ),
					'ctaLabel'       => sanitize_text_field( (string) ( $nfc_stand['ctaLabel'] ?? 'اسکن برای رزرو نوبت' ) ),
					'accentColor'    => sanitize_hex_color( (string) ( $nfc_stand['accentColor'] ?? '#0F766E' ) ) ?: '#0F766E',
					'theme'          => in_array( (string) ( $nfc_stand['theme'] ?? 'light' ), [ 'light', 'dark' ], true ) ? (string) $nfc_stand['theme'] : 'light',
					'includeQr'      => ! isset( $nfc_stand['includeQr'] ) || ! empty( $nfc_stand['includeQr'] ),
					'nfcSerialLabel' => sanitize_text_field( (string) ( $nfc_stand['nfcSerialLabel'] ?? '' ) ),
				];
			}
			$rows[] = $item;
		}
		return $rows;
	}

	/**
	 * Authenticated manager/admin snapshot of private tenant-scoped growth records.
	 */
	public static function get_growth_snapshot( WP_REST_Request $request ): WP_REST_Response {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$scope_id       = self::resolve_brand_scope_id( $canonical_id, $tenant_post_id );

		$sms_state = get_option( 'kk_sms_credits_' . $canonical_id, [ 'smsCredits' => 100, 'smsCreditsTotalPurchased' => 100 ] );
		if ( ! is_array( $sms_state ) ) {
			$sms_state = [ 'smsCredits' => 100, 'smsCreditsTotalPurchased' => 100 ];
		}

		$walk_in = get_option( 'kk_walkin_queue_' . $canonical_id, [] );
		$walk_in = is_array( $walk_in ) ? array_values( $walk_in ) : [];

		$passports_raw = get_option( 'kk_service_passports_' . $scope_id, [] );
		$passports     = is_array( $passports_raw ) ? array_values( $passports_raw ) : [];

		$wallets_raw = get_option( 'kk_wallets_' . $scope_id, [] );
		$wallets     = is_array( $wallets_raw ) ? array_values( $wallets_raw ) : [];

		return new WP_REST_Response(
			[
				'tenantId'                 => $canonical_id,
				'scopeTenantId'            => $scope_id,
				'smsCredits'               => max( 0, (int) ( $sms_state['smsCredits'] ?? 100 ) ),
				'smsCreditsTotalPurchased' => max( 0, (int) ( $sms_state['smsCreditsTotalPurchased'] ?? 100 ) ),
				'walkInQueue'              => $walk_in,
				'servicePassports'         => $passports,
				'customerWallets'          => $wallets,
			],
			200
		);
	}

	public static function get_customer_wallet( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$actor          = self::get_actor( $request );
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$scope_id       = self::resolve_brand_scope_id( $canonical_id, $tenant_post_id );

		$customer_id = sanitize_text_field( (string) $request->get_param( 'customerId' ) );
		if ( '' === $customer_id ) {
			$customer_id = $actor['user_id'];
		}

		// Customers may only inspect their own wallet.
		$is_self = $customer_id === $actor['user_id']
			|| ( 0 === strpos( $actor['user_id'], 'wp-' ) && $customer_id === substr( $actor['user_id'], 3 ) );
		if ( ! $is_self ) {
			$mgr_check = self::require_tenant_manager( $request );
			if ( is_wp_error( $mgr_check ) ) {
				return $mgr_check;
			}
		}

		$option_key = 'kk_wallets_' . $scope_id;
		$wallets    = get_option( $option_key, [] );
		$wallet     = ( is_array( $wallets ) && isset( $wallets[ $customer_id ] ) )
			? $wallets[ $customer_id ]
			: [
				'id'            => 'wal-' . $customer_id . '-' . $scope_id,
				'customerId'    => $customer_id,
				'scopeTenantId' => $scope_id,
				'balance'       => 0,
				'totalEarned'   => 0,
				'totalSpent'    => 0,
				'updatedAt'     => gmdate( 'c' ),
			];

		return new WP_REST_Response( [ 'wallet' => $wallet ], 200 );
	}

	public static function adjust_customer_wallet( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$scope_id       = self::resolve_brand_scope_id( $canonical_id, $tenant_post_id );
		$body           = $request->get_json_params();
		$customer_id    = sanitize_text_field( (string) ( $body['customerId'] ?? '' ) );
		$delta          = (int) round( (float) ( $body['delta'] ?? 0 ) );
		$description    = sanitize_text_field( (string) ( $body['description'] ?? '' ) );

		if ( '' === $customer_id || 0 === $delta || abs( $delta ) > 100000000 ) {
			return new WP_Error( 'kk_invalid_wallet_delta', 'مبلغ یا شناسه مشتری نامعتبر است.', [ 'status' => 400 ] );
		}

		$option_key = 'kk_wallets_' . $scope_id;
		$wallets    = get_option( $option_key, [] );
		if ( ! is_array( $wallets ) ) {
			$wallets = [];
		}

		$now      = gmdate( 'c' );
		$existing = $wallets[ $customer_id ] ?? [
			'id'            => 'wal-' . $customer_id . '-' . $scope_id,
			'customerId'    => $customer_id,
			'scopeTenantId' => $scope_id,
			'balance'       => 0,
			'totalEarned'   => 0,
			'totalSpent'    => 0,
			'updatedAt'     => $now,
		];

		$next_balance    = max( 0, (int) $existing['balance'] + $delta );
		$effective_delta = $next_balance - (int) $existing['balance'];

		$existing['balance']     = $next_balance;
		$existing['totalEarned'] = (int) $existing['totalEarned'] + max( 0, $effective_delta );
		$existing['totalSpent']  = (int) $existing['totalSpent'] + max( 0, -$effective_delta );
		$existing['updatedAt']   = $now;

		$wallets[ $customer_id ] = $existing;
		update_option( $option_key, $wallets, false );

		return new WP_REST_Response(
			[
				'wallet'      => $existing,
				'delta'       => $effective_delta,
				'description' => $description,
			],
			200
		);
	}

	public static function purchase_sms_credits( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$body           = $request->get_json_params();
		$pack_id        = sanitize_key( (string) ( $body['packId'] ?? '' ) );

		if ( ! isset( self::SMS_PACKS[ $pack_id ] ) ) {
			return new WP_Error( 'kk_invalid_sms_pack', 'بسته پیامک انتخاب‌شده معتبر نیست.', [ 'status' => 400 ] );
		}

		$pack       = self::SMS_PACKS[ $pack_id ];
		$option_key = 'kk_sms_credits_' . $canonical_id;
		$state      = get_option( $option_key, [ 'smsCredits' => 100, 'smsCreditsTotalPurchased' => 100 ] );
		if ( ! is_array( $state ) ) {
			$state = [ 'smsCredits' => 100, 'smsCreditsTotalPurchased' => 100 ];
		}

		$state['smsCredits']               = (int) ( $state['smsCredits'] ?? 100 ) + $pack['credits'];
		$state['smsCreditsTotalPurchased'] = (int) ( $state['smsCreditsTotalPurchased'] ?? 100 ) + $pack['credits'];
		$state['updatedAt']                = gmdate( 'c' );
		update_option( $option_key, $state, false );

		return new WP_REST_Response(
			[
				'ok'                       => true,
				'packId'                   => $pack_id,
				'creditsAdded'             => $pack['credits'],
				'smsCredits'               => $state['smsCredits'],
				'smsCreditsTotalPurchased' => $state['smsCreditsTotalPurchased'],
				'mode'                     => 'sandbox_preview',
			],
			200
		);
	}

	public static function create_waitlist( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$actor   = self::get_actor( $request );
		$body    = $request->get_json_params();
		$date    = sanitize_text_field( (string) ( $body['date'] ?? '' ) );
		$time    = sanitize_text_field( (string) ( $body['desiredTime'] ?? '' ) );
		$raw_tid = sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) );
		if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) || ! preg_match( '/^\d{2}:\d{2}$/', $time ) || '' === $raw_tid ) {
			return new WP_Error( 'kk_validation', 'اطلاعات لیست انتظار معتبر نیست.', [ 'status' => 422 ] );
		}
		$post_tid     = self::resolve_tenant_post_id( $raw_tid );
		$canonical_id = self::canonical_tenant_id( $raw_tid, $post_tid );

		$wl_id = wp_insert_post(
			[
				'post_type'   => 'kk_waitlist',
				'post_status' => 'publish',
				'post_title'  => $date . ' ' . $time,
			],
			true
		);
		if ( is_wp_error( $wl_id ) ) {
			return $wl_id;
		}
		update_post_meta( $wl_id, '_kk_tenant_id', $canonical_id );
		update_post_meta( $wl_id, '_kk_service_id', sanitize_text_field( (string) ( $body['serviceId'] ?? '' ) ) );
		update_post_meta( $wl_id, '_kk_service_name', sanitize_text_field( (string) ( $body['serviceName'] ?? '' ) ) );
		update_post_meta( $wl_id, '_kk_customer_id', $actor['user_id'] );
		update_post_meta( $wl_id, '_kk_date', $date );
		update_post_meta( $wl_id, '_kk_desired_time', $time );
		update_post_meta( $wl_id, '_kk_status', 'waiting' );
		update_post_meta( $wl_id, '_kk_created_at', gmdate( 'c' ) );

		return new WP_REST_Response( [ 'ok' => true, 'id' => 'wp-wl-' . $wl_id ], 201 );
	}

	private static function promote_next_fifo_waitlist( string $canonical_id, string $date, string $service_id ): ?string {
		$candidates = get_posts(
			[
				'post_type'      => 'kk_waitlist',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
				'meta_query'     => [
					'relation' => 'AND',
					[ 'key' => '_kk_tenant_id', 'value' => $canonical_id ],
					[ 'key' => '_kk_date', 'value' => $date ],
					[ 'key' => '_kk_status', 'value' => 'waiting' ],
				],
			]
		);
		if ( empty( $candidates ) ) {
			return null;
		}
		usort(
			$candidates,
			static function ( $a, $b ): int {
				$ca = (string) ( get_post_meta( $a->ID, '_kk_created_at', true ) ?: $a->post_date_gmt );
				$cb = (string) ( get_post_meta( $b->ID, '_kk_created_at', true ) ?: $b->post_date_gmt );
				return strcmp( $ca, $cb );
			}
		);
		$picked = null;
		foreach ( $candidates as $cand ) {
			if ( '' !== $service_id && (string) get_post_meta( $cand->ID, '_kk_service_id', true ) === $service_id ) {
				$picked = $cand;
				break;
			}
		}
		$picked = $picked ?? $candidates[0];
		$exp    = gmdate( 'c', time() + 1800 );
		update_post_meta( $picked->ID, '_kk_status', 'notified' );
		update_post_meta( $picked->ID, '_kk_notified_at', gmdate( 'c' ) );
		update_post_meta( $picked->ID, '_kk_offer_expires_at', $exp );
		return 'wp-wl-' . $picked->ID;
	}

	public static function leave_waitlist( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$actor  = self::get_actor( $request );
		$raw_wl = sanitize_text_field( (string) $request->get_param( 'wlId' ) );
		$wl_pid = absint( str_replace( 'wp-wl-', '', $raw_wl ) );
		if ( $wl_pid <= 0 || 'kk_waitlist' !== get_post_type( $wl_pid ) ) {
			return new WP_REST_Response( [ 'ok' => true, 'escalatedId' => null ], 200 );
		}
		$owner_uid    = (string) get_post_meta( $wl_pid, '_kk_customer_id', true );
		$tenant_id    = (string) get_post_meta( $wl_pid, '_kk_tenant_id', true );
		$tenant_pid   = self::resolve_tenant_post_id( $tenant_id );
		$is_manager   = $tenant_pid > 0 && KK_Security::actor_owns_tenant( $actor, $tenant_pid );
		if ( 'admin' !== $actor['role'] && $owner_uid !== $actor['user_id'] && ! $is_manager ) {
			return new WP_Error( 'kk_forbidden', 'شما مجاز به حذف این درخواست لیست انتظار نیستید.', [ 'status' => 403 ] );
		}
		$was_notified = 'notified' === (string) get_post_meta( $wl_pid, '_kk_status', true );
		$date         = (string) get_post_meta( $wl_pid, '_kk_date', true );
		$service_id   = (string) get_post_meta( $wl_pid, '_kk_service_id', true );
		wp_delete_post( $wl_pid, true );

		$escalated_id = $was_notified ? self::promote_next_fifo_waitlist( $tenant_id, $date, $service_id ) : null;
		return new WP_REST_Response( [ 'ok' => true, 'escalatedId' => $escalated_id ], 200 );
	}

	public static function get_waitlist_auto_fill( WP_REST_Request $request ): WP_REST_Response {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$date           = sanitize_text_field( (string) $request->get_param( 'date' ) );

		$posts = get_posts(
			[
				'post_type'      => 'kk_waitlist',
				'post_status'    => 'publish',
				'posts_per_page' => 200,
				'meta_query'     => [ [ 'key' => '_kk_tenant_id', 'value' => $canonical_id ] ],
			]
		);
		$now_ts = time();
		foreach ( $posts as $post ) {
			$st  = (string) get_post_meta( $post->ID, '_kk_status', true );
			$exp = (string) get_post_meta( $post->ID, '_kk_offer_expires_at', true );
			if ( 'notified' === $st && '' !== $exp && strtotime( $exp ) !== false && strtotime( $exp ) <= $now_ts ) {
				update_post_meta( $post->ID, '_kk_status', 'expired' );
				self::promote_next_fifo_waitlist(
					$canonical_id,
					(string) get_post_meta( $post->ID, '_kk_date', true ),
					(string) get_post_meta( $post->ID, '_kk_service_id', true )
				);
			}
		}

		$waiting = [];
		foreach ( $posts as $post ) {
			$st = (string) get_post_meta( $post->ID, '_kk_status', true );
			$d  = (string) get_post_meta( $post->ID, '_kk_date', true );
			if ( 'waiting' !== $st || ( '' !== $date && $d !== $date ) ) {
				continue;
			}
			$waiting[] = [
				'id'          => 'wp-wl-' . $post->ID,
				'tenantId'    => $canonical_id,
				'serviceId'   => (string) get_post_meta( $post->ID, '_kk_service_id', true ),
				'serviceName' => (string) get_post_meta( $post->ID, '_kk_service_name', true ),
				'customerId'  => (string) get_post_meta( $post->ID, '_kk_customer_id', true ),
				'date'        => $d,
				'desiredTime' => (string) get_post_meta( $post->ID, '_kk_desired_time', true ),
				'status'      => 'waiting',
				'createdAt'   => (string) ( get_post_meta( $post->ID, '_kk_created_at', true ) ?: $post->post_date_gmt ),
			];
		}

		$legacy = get_option( 'kk_waitlist_' . $canonical_id, [] );
		if ( is_array( $legacy ) ) {
			foreach ( $legacy as $item ) {
				if ( is_array( $item ) && 'waiting' === ( $item['status'] ?? '' ) && ( '' === $date || ( $item['date'] ?? '' ) === $date ) ) {
					$waiting[] = $item;
				}
			}
		}
		usort(
			$waiting,
			static function ( array $a, array $b ): int {
				return strcmp( (string) ( $a['createdAt'] ?? '' ), (string) ( $b['createdAt'] ?? '' ) );
			}
		);

		return new WP_REST_Response(
			[
				'tenantId'     => $canonical_id,
				'date'         => $date,
				'offerMinutes' => 30,
				'entries'      => $waiting,
			],
			200
		);
	}

	public static function save_service_passport( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$actor          = self::get_actor( $request );
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		// Server-derived brand root scope prevents cross-tenant overwrite via client body.
		$scope_id       = self::resolve_brand_scope_id( $canonical_id, $tenant_post_id );

		$body  = $request->get_json_params();
		$phone = sanitize_text_field( (string) ( $body['customerPhone'] ?? '' ) );
		if ( '' === $phone ) {
			return new WP_Error( 'kk_invalid_passport_phone', 'شماره مشتری نامعتبر است.', [ 'status' => 400 ] );
		}

		$vertical   = sanitize_key( (string) ( $body['vertical'] ?? 'generic' ) );
		$notes      = sanitize_textarea_field( (string) ( $body['notes'] ?? '' ) );
		$raw_fields = is_array( $body['fields'] ?? null ) ? $body['fields'] : [];
		$fields     = [];
		foreach ( $raw_fields as $k => $v ) {
			$ck = sanitize_key( (string) $k );
			if ( '' !== $ck ) {
				$fields[ $ck ] = sanitize_text_field( (string) $v );
			}
		}

		$option_key = 'kk_service_passports_' . $scope_id;
		$all        = get_option( $option_key, [] );
		if ( ! is_array( $all ) ) {
			$all = [];
		}

		$entry = [
			'id'            => sanitize_key( (string) ( $body['id'] ?? ( 'psp-' . $scope_id . '-' . md5( $phone ) ) ) ),
			'scopeTenantId' => $scope_id,
			'customerPhone' => $phone,
			'vertical'      => $vertical,
			'fields'        => $fields,
			'notes'         => $notes,
			'updatedAt'     => gmdate( 'c' ),
			'updatedBy'     => $actor['user_id'],
		];
		$all[ $phone ] = $entry;
		update_option( $option_key, $all, false );

		return new WP_REST_Response( [ 'ok' => true, 'passport' => $entry ], 200 );
	}

	public static function trigger_delay_cascade( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$actor          = self::get_actor( $request );
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$body           = $request->get_json_params();
		$date           = sanitize_text_field( (string) ( $body['date'] ?? '' ) );
		$from_time      = sanitize_text_field( (string) ( $body['fromStartTime'] ?? '' ) );
		$delay_minutes  = max( 5, min( 120, (int) round( (float) ( $body['delayMinutes'] ?? 15 ) ) ) );

		if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) || ! preg_match( '/^\d{2}:\d{2}$/', $from_time ) ) {
			return new WP_Error( 'kk_invalid_delay_payload', 'تاریخ یا ساعت شروع نامعتبر است.', [ 'status' => 400 ] );
		}

		$log_key = 'kk_delay_events_' . $canonical_id;
		$events  = get_option( $log_key, [] );
		if ( ! is_array( $events ) ) {
			$events = [];
		}
		$event = [
			'tenantId'      => $canonical_id,
			'date'          => $date,
			'fromStartTime' => $from_time,
			'delayMinutes'  => $delay_minutes,
			'actorUserId'   => $actor['user_id'],
			'createdAt'     => gmdate( 'c' ),
		];
		array_unshift( $events, $event );
		update_option( $log_key, array_slice( $events, 0, 50 ), false );

		return new WP_REST_Response( [ 'ok' => true, 'event' => $event ], 200 );
	}

	public static function check_in_appointment( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$appt_id        = sanitize_key( (string) $request->get_param( 'apptId' ) );
		$body           = $request->get_json_params();
		$phase          = sanitize_key( (string) ( $body['phase'] ?? 'check_in' ) );
		$timestamp      = sanitize_text_field( (string) ( $body['timestamp'] ?? gmdate( 'c' ) ) );
		$threshold      = max( 1, min( 120, (int) round( (float) ( $body['thresholdMinutes'] ?? 15 ) ) ) );

		if ( '' === $appt_id || ! in_array( $phase, [ 'check_in', 'start' ], true ) ) {
			return new WP_Error( 'kk_invalid_checkin', 'درخواست چک‌این نامعتبر است.', [ 'status' => 400 ] );
		}

		$option_key = 'kk_checkins_' . $canonical_id;
		$records    = get_option( $option_key, [] );
		if ( ! is_array( $records ) ) {
			$records = [];
		}

		$current = is_array( $records[ $appt_id ] ?? null ) ? $records[ $appt_id ] : [];
		if ( 'check_in' === $phase ) {
			$current['checkedInAt']              = $current['checkedInAt'] ?? $timestamp;
			$current['zeroWaitThresholdMinutes'] = $threshold;
		} else {
			$current['serviceStartedAt']         = $timestamp;
			$current['zeroWaitThresholdMinutes'] = $threshold;
			$checked_in_ts                       = isset( $current['checkedInAt'] ) ? strtotime( (string) $current['checkedInAt'] ) : false;
			$started_ts                          = strtotime( $timestamp );
			$wait_minutes                        = ( $checked_in_ts && $started_ts && $started_ts > $checked_in_ts )
				? (int) round( ( $started_ts - $checked_in_ts ) / 60 )
				: 0;
			$current['waitDelayMinutes'] = $wait_minutes;
		}
		$current['updatedAt'] = gmdate( 'c' );
		$records[ $appt_id ]  = $current;
		update_option( $option_key, $records, false );

		return new WP_REST_Response(
			[
				'ok'               => true,
				'appointmentId'    => $appt_id,
				'phase'            => $phase,
				'waitDelayMinutes' => (int) ( $current['waitDelayMinutes'] ?? 0 ),
			],
			200
		);
	}

	public static function get_walk_in_queue( WP_REST_Request $request ): WP_REST_Response {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$entries        = get_option( 'kk_walkin_queue_' . $canonical_id, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}
		return new WP_REST_Response( [ 'entries' => array_values( $entries ) ], 200 );
	}

	public static function get_public_walk_in_queue( WP_REST_Request $request ): WP_REST_Response {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$entries        = get_option( 'kk_walkin_queue_' . $canonical_id, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}
		$public_rows = [];
		foreach ( $entries as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$status = (string) ( $item['status'] ?? '' );
			if ( 'waiting' !== $status && 'called' !== $status ) {
				continue;
			}
			$raw_name      = trim( sanitize_text_field( (string) ( $item['customerName'] ?? '' ) ) );
			$parts         = preg_split( '/\s+/', $raw_name );
			$first_name    = ( is_array( $parts ) && isset( $parts[0] ) && '' !== $parts[0] ) ? $parts[0] : 'مراجع';
			$public_rows[] = [
				'number'       => (int) ( $item['number'] ?? 0 ),
				'status'       => $status,
				'displayLabel' => $first_name,
			];
		}
		return new WP_REST_Response( [ 'entries' => $public_rows ], 200 );
	}

	public static function mutate_walk_in_queue( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$raw_id         = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_post_id = self::resolve_tenant_post_id( $raw_id );
		$canonical_id   = self::canonical_tenant_id( $raw_id, $tenant_post_id );
		$body           = $request->get_json_params();
		$action         = sanitize_key( (string) ( $body['action'] ?? '' ) );
		$option_key     = 'kk_walkin_queue_' . $canonical_id;
		$entries        = get_option( $option_key, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}

		if ( 'add' === $action ) {
			$customer_name  = sanitize_text_field( (string) ( $body['customerName'] ?? '' ) );
			$customer_phone = sanitize_text_field( (string) ( $body['customerPhone'] ?? '' ) );
			$service_name   = sanitize_text_field( (string) ( $body['serviceName'] ?? '' ) );
			if ( '' === $customer_name ) {
				return new WP_Error( 'kk_invalid_queue_name', 'نام مشتری الزامی است.', [ 'status' => 400 ] );
			}
			$max_num = 0;
			foreach ( $entries as $item ) {
				if ( is_array( $item ) && (int) ( $item['number'] ?? 0 ) > $max_num ) {
					$max_num = (int) $item['number'];
				}
			}
			$entry = [
				'id'            => 'wkq-' . wp_generate_password( 10, false, false ),
				'tenantId'      => $canonical_id,
				'number'        => $max_num + 1,
				'customerName'  => $customer_name,
				'customerPhone' => $customer_phone,
				'serviceName'   => $service_name,
				'status'        => 'waiting',
				'createdAt'     => gmdate( 'c' ),
			];
			array_unshift( $entries, $entry );
			update_option( $option_key, array_slice( $entries, 0, 200 ), false );
			return new WP_REST_Response( [ 'ok' => true, 'entry' => $entry ], 200 );
		}

		if ( 'status' === $action ) {
			$ticket_id = sanitize_text_field( (string) ( $body['ticketId'] ?? '' ) );
			$status    = sanitize_key( (string) ( $body['status'] ?? '' ) );
			$allowed   = [ 'waiting', 'called', 'done', 'cancelled' ];
			if ( '' === $ticket_id || ! in_array( $status, $allowed, true ) ) {
				return new WP_Error( 'kk_invalid_queue_status', 'وضعیت صف نامعتبر است.', [ 'status' => 400 ] );
			}
			$found = false;
			foreach ( $entries as &$item ) {
				if ( is_array( $item ) && (string) ( $item['id'] ?? '' ) === $ticket_id ) {
					$item['status'] = $status;
					$found          = true;
					break;
				}
			}
			unset( $item );
			if ( ! $found ) {
				return new WP_Error( 'kk_queue_not_found', 'نوبت صف یافت نشد.', [ 'status' => 404 ] );
			}
			update_option( $option_key, $entries, false );
			return new WP_REST_Response( [ 'ok' => true ], 200 );
		}

		return new WP_Error( 'kk_invalid_queue_action', 'عملیات صف نامعتبر است.', [ 'status' => 400 ] );
	}
}
