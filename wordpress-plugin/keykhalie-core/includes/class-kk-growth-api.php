<?php
/**
 * Phase 4 Growth, Wallet, SMS Credit Packs & Waitlist Auto-Fill REST API.
 * Registered independently of class-kk-rest-api.php to keep modules modular.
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
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/appointments/(?P<apptId>[a-zA-Z0-9_-]+)/check-in',
			[
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => [ __CLASS__, 'check_in_appointment' ],
				'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
			]
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/walk-in-queue',
			[
				[
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => [ __CLASS__, 'get_walk_in_queue' ],
					'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
				],
				[
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => [ __CLASS__, 'mutate_walk_in_queue' ],
					'permission_callback' => [ __CLASS__, 'require_tenant_manager' ],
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

	public static function require_authenticated(): bool|WP_Error {
		if ( get_current_user_id() <= 0 ) {
			return new WP_Error( 'kk_unauthorized', 'لطفاً ابتدا وارد حساب کاربری شوید.', [ 'status' => 401 ] );
		}
		return true;
	}

	public static function require_tenant_manager( WP_REST_Request $request ): bool|WP_Error {
		$user_id = get_current_user_id();
		if ( $user_id <= 0 ) {
			return new WP_Error( 'kk_unauthorized', 'لطفاً ابتدا وارد حساب کاربری شوید.', [ 'status' => 401 ] );
		}
		if ( class_exists( 'KK_Security' ) && method_exists( 'KK_Security', 'can_manage_platform' ) && KK_Security::can_manage_platform( $user_id ) ) {
			return true;
		}
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$tenant_ids = get_user_meta( $user_id, '_kk_tenant_ids', true );
		if ( is_array( $tenant_ids ) && in_array( $tenant_id, $tenant_ids, true ) ) {
			return true;
		}
		$single_tenant = (string) get_user_meta( $user_id, '_kk_tenant_id', true );
		if ( $single_tenant !== '' && $single_tenant === $tenant_id ) {
			return true;
		}
		return new WP_Error( 'kk_forbidden', 'شما دسترسی مدیریت این مجموعه را ندارید.', [ 'status' => 403 ] );
	}

	public static function get_customer_wallet( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id   = sanitize_key( (string) $request->get_param( 'id' ) );
		$actor_id    = get_current_user_id();
		$customer_id = sanitize_text_field( (string) $request->get_param( 'customerId' ) );
		if ( $customer_id === '' ) {
			$customer_id = (string) $actor_id;
		}

		// Customers may only inspect their own wallet.
		if ( $customer_id !== (string) $actor_id ) {
			$mgr_check = self::require_tenant_manager( $request );
			if ( is_wp_error( $mgr_check ) ) {
				return $mgr_check;
			}
		}

		$option_key = 'kk_wallets_' . $tenant_id;
		$wallets    = get_option( $option_key, [] );
		$wallet     = ( is_array( $wallets ) && isset( $wallets[ $customer_id ] ) )
			? $wallets[ $customer_id ]
			: [
				'id'            => 'wal-' . $customer_id . '-' . $tenant_id,
				'customerId'    => $customer_id,
				'scopeTenantId' => $tenant_id,
				'balance'       => 0,
				'totalEarned'   => 0,
				'totalSpent'    => 0,
				'updatedAt'     => gmdate( 'c' ),
			];

		return new WP_REST_Response( [ 'wallet' => $wallet ], 200 );
	}

	public static function adjust_customer_wallet( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id   = sanitize_key( (string) $request->get_param( 'id' ) );
		$body        = $request->get_json_params();
		$customer_id = sanitize_text_field( (string) ( $body['customerId'] ?? '' ) );
		$delta       = (int) round( (float) ( $body['delta'] ?? 0 ) );
		$description = sanitize_text_field( (string) ( $body['description'] ?? '' ) );

		if ( $customer_id === '' || $delta === 0 || abs( $delta ) > 100000000 ) {
			return new WP_Error( 'kk_invalid_wallet_delta', 'مبلغ یا شناسه مشتری نامعتبر است.', [ 'status' => 400 ] );
		}

		$option_key = 'kk_wallets_' . $tenant_id;
		$wallets    = get_option( $option_key, [] );
		if ( ! is_array( $wallets ) ) {
			$wallets = [];
		}

		$now      = gmdate( 'c' );
		$existing = $wallets[ $customer_id ] ?? [
			'id'            => 'wal-' . $customer_id . '-' . $tenant_id,
			'customerId'    => $customer_id,
			'scopeTenantId' => $tenant_id,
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
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$body      = $request->get_json_params();
		$pack_id   = sanitize_key( (string) ( $body['packId'] ?? '' ) );

		if ( ! isset( self::SMS_PACKS[ $pack_id ] ) ) {
			return new WP_Error( 'kk_invalid_sms_pack', 'بسته پیامک انتخاب‌شده معتبر نیست.', [ 'status' => 400 ] );
		}

		$pack       = self::SMS_PACKS[ $pack_id ];
		$option_key = 'kk_sms_credits_' . $tenant_id;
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

	public static function get_waitlist_auto_fill( WP_REST_Request $request ): WP_REST_Response {
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$date      = sanitize_text_field( (string) $request->get_param( 'date' ) );
		$entries   = get_option( 'kk_waitlist_' . $tenant_id, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}

		$filtered = array_values(
			array_filter(
				$entries,
				static function ( $item ) use ( $date ): bool {
					if ( ! is_array( $item ) ) {
						return false;
					}
					if ( ( $item['status'] ?? '' ) !== 'waiting' ) {
						return false;
					}
					return $date === '' || ( ( $item['date'] ?? '' ) === $date );
				}
			)
		);

		return new WP_REST_Response(
			[
				'tenantId' => $tenant_id,
				'date'     => $date,
				'entries'  => $filtered,
			],
			200
		);
	}

	public static function save_service_passport( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$body      = $request->get_json_params();
		$phone     = sanitize_text_field( (string) ( $body['customerPhone'] ?? '' ) );
		if ( $phone === '' ) {
			return new WP_Error( 'kk_invalid_passport_phone', 'شماره مشتری نامعتبر است.', [ 'status' => 400 ] );
		}

		$scope_id = sanitize_key( (string) ( $body['scopeTenantId'] ?? $tenant_id ) );
		if ( $scope_id === '' ) {
			$scope_id = $tenant_id;
		}
		$vertical = sanitize_key( (string) ( $body['vertical'] ?? 'generic' ) );
		$notes    = sanitize_textarea_field( (string) ( $body['notes'] ?? '' ) );
		$raw_fields = is_array( $body['fields'] ?? null ) ? $body['fields'] : [];
		$fields   = [];
		foreach ( $raw_fields as $k => $v ) {
			$ck = sanitize_key( (string) $k );
			if ( $ck !== '' ) {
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
			'updatedBy'     => (string) get_current_user_id(),
		];
		$all[ $phone ] = $entry;
		update_option( $option_key, $all, false );

		return new WP_REST_Response( [ 'ok' => true, 'passport' => $entry ], 200 );
	}

	public static function trigger_delay_cascade( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id     = sanitize_key( (string) $request->get_param( 'id' ) );
		$body          = $request->get_json_params();
		$date          = sanitize_text_field( (string) ( $body['date'] ?? '' ) );
		$from_time     = sanitize_text_field( (string) ( $body['fromStartTime'] ?? '' ) );
		$delay_minutes = max( 5, min( 120, (int) round( (float) ( $body['delayMinutes'] ?? 15 ) ) ) );

		if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date ) || ! preg_match( '/^\d{2}:\d{2}$/', $from_time ) ) {
			return new WP_Error( 'kk_invalid_delay_payload', 'تاریخ یا ساعت شروع نامعتبر است.', [ 'status' => 400 ] );
		}

		$log_key = 'kk_delay_events_' . $tenant_id;
		$events  = get_option( $log_key, [] );
		if ( ! is_array( $events ) ) {
			$events = [];
		}
		$event = [
			'tenantId'      => $tenant_id,
			'date'          => $date,
			'fromStartTime' => $from_time,
			'delayMinutes'  => $delay_minutes,
			'actorUserId'   => get_current_user_id(),
			'createdAt'     => gmdate( 'c' ),
		];
		array_unshift( $events, $event );
		update_option( $log_key, array_slice( $events, 0, 50 ), false );

		return new WP_REST_Response( [ 'ok' => true, 'event' => $event ], 200 );
	}

	public static function check_in_appointment( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$appt_id   = sanitize_key( (string) $request->get_param( 'apptId' ) );
		$body      = $request->get_json_params();
		$phase     = sanitize_key( (string) ( $body['phase'] ?? 'check_in' ) );
		$timestamp = sanitize_text_field( (string) ( $body['timestamp'] ?? gmdate( 'c' ) ) );
		$threshold = max( 1, min( 120, (int) round( (float) ( $body['thresholdMinutes'] ?? 15 ) ) ) );

		if ( $appt_id === '' || ! in_array( $phase, [ 'check_in', 'start' ], true ) ) {
			return new WP_Error( 'kk_invalid_checkin', 'درخواست چک‌این نامعتبر است.', [ 'status' => 400 ] );
		}

		$option_key = 'kk_checkins_' . $tenant_id;
		$records    = get_option( $option_key, [] );
		if ( ! is_array( $records ) ) {
			$records = [];
		}

		$current = is_array( $records[ $appt_id ] ?? null ) ? $records[ $appt_id ] : [];
		if ( $phase === 'check_in' ) {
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
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$entries   = get_option( 'kk_walkin_queue_' . $tenant_id, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}
		return new WP_REST_Response( [ 'entries' => array_values( $entries ) ], 200 );
	}

	public static function get_public_walk_in_queue( WP_REST_Request $request ): WP_REST_Response {
		$tenant_id = sanitize_key( (string) $request->get_param( 'id' ) );
		$entries   = get_option( 'kk_walkin_queue_' . $tenant_id, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}
		$public_rows = [];
		foreach ( $entries as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$status = (string) ( $item['status'] ?? '' );
			if ( $status !== 'waiting' && $status !== 'called' ) {
				continue;
			}
			$raw_name   = trim( sanitize_text_field( (string) ( $item['customerName'] ?? '' ) ) );
			$parts      = preg_split( '/\s+/', $raw_name );
			$first_name = ( is_array( $parts ) && isset( $parts[0] ) && $parts[0] !== '' ) ? $parts[0] : 'مراجع';
			$public_rows[] = [
				'number'       => (int) ( $item['number'] ?? 0 ),
				'status'       => $status,
				'displayLabel' => $first_name,
			];
		}
		return new WP_REST_Response( [ 'entries' => $public_rows ], 200 );
	}

	public static function mutate_walk_in_queue( WP_REST_Request $request ): WP_REST_Response|WP_Error {
		$tenant_id  = sanitize_key( (string) $request->get_param( 'id' ) );
		$body       = $request->get_json_params();
		$action     = sanitize_key( (string) ( $body['action'] ?? '' ) );
		$option_key = 'kk_walkin_queue_' . $tenant_id;
		$entries    = get_option( $option_key, [] );
		if ( ! is_array( $entries ) ) {
			$entries = [];
		}

		if ( $action === 'add' ) {
			$customer_name  = sanitize_text_field( (string) ( $body['customerName'] ?? '' ) );
			$customer_phone = sanitize_text_field( (string) ( $body['customerPhone'] ?? '' ) );
			$service_name   = sanitize_text_field( (string) ( $body['serviceName'] ?? '' ) );
			if ( $customer_name === '' ) {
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
				'tenantId'      => $tenant_id,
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

		if ( $action === 'status' ) {
			$ticket_id = sanitize_text_field( (string) ( $body['ticketId'] ?? '' ) );
			$status    = sanitize_key( (string) ( $body['status'] ?? '' ) );
			$allowed   = [ 'waiting', 'called', 'done', 'cancelled' ];
			if ( $ticket_id === '' || ! in_array( $status, $allowed, true ) ) {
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
