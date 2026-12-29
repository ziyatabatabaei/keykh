<?php
/**
 * WordPress User Roles & REST Authentication (/wp-json/kk/v1/auth/*) for KeyKhalie.
 * Never stores or returns plaintext passwords; leverages wp_authenticate & wp_create_user.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Auth {

	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'register_roles' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	public static function register_roles(): void {
		if ( null === get_role( 'kk_customer' ) ) {
			add_role(
				'kk_customer',
				'مشتری کی خالیه',
				array(
					'read' => true,
				)
			);
		}
		if ( null === get_role( 'kk_manager' ) ) {
			add_role(
				'kk_manager',
				'مدیر کسب‌وکار کی خالیه',
				array(
					'read'         => true,
					'upload_files' => true,
				)
			);
		}
	}

	public static function register_routes(): void {
		register_rest_route(
			KK_REST_API::NAMESPACE,
			'/auth/login',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_login' ),
				'permission_callback' => array( __CLASS__, 'can_call_auth_endpoint' ),
			)
		);

		register_rest_route(
			KK_REST_API::NAMESPACE,
			'/auth/register',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_register' ),
				'permission_callback' => array( __CLASS__, 'can_call_auth_endpoint' ),
			)
		);

		register_rest_route(
			KK_REST_API::NAMESPACE,
			'/auth/me',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'handle_me' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		register_rest_route(
			KK_REST_API::NAMESPACE,
			'/auth/logout',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_logout' ),
				'permission_callback' => '__return_true',
			)
		);
	}

	/**
	 * Guard login/register routes through the Next.js BFF secret whenever KK_INTERNAL_API_SECRET is configured.
	 */
	public static function can_call_auth_endpoint( WP_REST_Request $request ): bool {
		$has_configured_secret = ( defined( 'KK_INTERNAL_API_SECRET' ) && strlen( trim( (string) KK_INTERNAL_API_SECRET ) ) >= 24 )
			|| ( is_string( getenv( 'KK_INTERNAL_API_SECRET' ) ) && strlen( trim( (string) getenv( 'KK_INTERNAL_API_SECRET' ) ) ) >= 24 );

		if ( $has_configured_secret ) {
			return KK_Security::has_valid_internal_secret( $request );
		}

		// Local dev fallback only when WP_DEBUG is explicitly true and secret is unset.
		return defined( 'WP_DEBUG' ) && WP_DEBUG;
	}

	public static function handle_login( WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'اطلاعات ورود نامعتبر است.', array( 'status' => 400 ) );
		}

		$raw_phone = trim( (string) ( $body['phone'] ?? '' ) );
		$phone     = self::normalize_phone( $raw_phone );
		$password  = (string) ( $body['password'] ?? '' );

		if ( '' === $phone || '' === $password ) {
			return new WP_Error( 'kk_validation', 'شماره موبایل و رمز عبور الزامی است.', array( 'status' => 422 ) );
		}

		// Rate limiting per verified client IP + normalized identifier (max 8 attempts / 15 min)
		$ip_raw    = KK_Security::get_client_ip( $request );
		$rl_key    = 'kk_login_rl_' . md5( $ip_raw . '|' . strtolower( $phone ) );
		$attempts  = (int) get_transient( $rl_key );
		if ( $attempts >= 8 ) {
			return new WP_Error( 'kk_rate_limited', 'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.', array( 'status' => 429 ) );
		}

		$blocked_users = array( 'admin', 'administrator', 'root', 'superadmin', 'superuser', 'manager', 'owner', 'demo', 'test', 'user', 'guest' );
		$weak_passes   = array( 'demo', 'admin', 'admin123', 'root', 'test', 'test123', 'manager', 'password', 'password123', 'qwerty', '1234', '12345', '123456', '12345678' );
		if ( in_array( strtolower( $raw_phone ), $blocked_users, true ) || in_array( strtolower( trim( $password ) ), $weak_passes, true ) ) {
			set_transient( $rl_key, $attempts + 1, 15 * MINUTE_IN_SECONDS );
			return new WP_Error( 'kk_auth_failed', 'ورود با نام کاربری یا رمز عبور پیش‌فرض مجاز نیست.', array( 'status' => 403 ) );
		}

		$users = get_users(
			array(
				'meta_key'   => '_kk_phone',
				'meta_value' => $phone,
				'number'     => 1,
			)
		);

		$wp_user = ! empty( $users ) ? $users[0] : get_user_by( 'login', $phone );
		if ( ! $wp_user instanceof WP_User ) {
			set_transient( $rl_key, $attempts + 1, 15 * MINUTE_IN_SECONDS );
			return new WP_Error( 'kk_auth_failed', 'شماره موبایل یا رمز عبور نادرست است.', array( 'status' => 401 ) );
		}

		$auth = wp_authenticate( $wp_user->user_login, $password );
		if ( is_wp_error( $auth ) ) {
			set_transient( $rl_key, $attempts + 1, 15 * MINUTE_IN_SECONDS );
			return new WP_Error( 'kk_auth_failed', 'شماره موبایل یا رمز عبور نادرست است.', array( 'status' => 401 ) );
		}

		delete_transient( $rl_key );

		return rest_ensure_response(
			array(
				'ok'   => true,
				'user' => self::serialize_user( $auth ),
			)
		);
	}

	public static function handle_register( WP_REST_Request $request ) {
		$ip = KK_Security::get_client_ip( $request );
		if ( ! KK_Security::check_rate_limit( 'register', $ip, 5, HOUR_IN_SECONDS ) ) {
			return new WP_Error( 'kk_rate_limited', 'تعداد درخواست‌های ثبت‌نام از این IP بیش از حد مجاز است. لطفاً ساعتی دیگر تلاش کنید.', array( 'status' => 429 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'اطلاعات ثبت‌نام نامعتبر است.', array( 'status' => 400 ) );
		}

		$name     = sanitize_text_field( (string) ( $body['name'] ?? '' ) );
		$phone    = self::normalize_phone( (string) ( $body['phone'] ?? '' ) );
		$password = (string) ( $body['password'] ?? '' );
		$role     = 'manager' === (string) ( $body['role'] ?? 'customer' ) ? 'manager' : 'customer';

		$weak_passes = array( 'demo', 'admin', 'admin123', 'root', 'test', 'test123', 'manager', 'password', 'password123', 'qwerty', '1234', '12345', '123456', '12345678' );
		if ( mb_strlen( $name ) < 2 || ! preg_match( '/^09\d{9}$/', $phone ) || strlen( $password ) < 8 || in_array( strtolower( trim( $password ) ), $weak_passes, true ) ) {
			return new WP_Error( 'kk_validation', 'نام کامل، شماره موبایل معتبر (09...) و رمز عبور قوی حداقل ۸ کاراکتری (غیرپیش‌فرض) وارد کنید.', array( 'status' => 422 ) );
		}

		$existing = get_users(
			array(
				'meta_key'   => '_kk_phone',
				'meta_value' => $phone,
				'number'     => 1,
			)
		);
		if ( ! empty( $existing ) || username_exists( $phone ) ) {
			return new WP_Error( 'kk_phone_exists', 'این شماره موبایل قبلاً ثبت شده است.', array( 'status' => 409 ) );
		}

		$slug = sanitize_title( (string) ( $body['businessSlug'] ?? '' ) );
		if ( 'manager' === $role ) {
			$reserved_slugs = array( 'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'dashboard', 'plans', 'about', 'contact', 'business', 'businesses' );
			if ( ! preg_match( '/^[a-z0-9][a-z0-9-]{2,31}$/', $slug ) || in_array( $slug, $reserved_slugs, true ) ) {
				return new WP_Error( 'kk_invalid_slug', 'نامک ساب‌دامین معتبر نیست یا رزرو شده است (۳ تا ۳۲ کاراکتر حروف کوچک انگلیسی یا خط تیره).', array( 'status' => 422 ) );
			}
			$dup_tenant = get_posts(
				array(
					'post_type'      => 'kk_tenant',
					'post_status'    => 'publish',
					'posts_per_page' => 1,
					'meta_key'       => '_kk_slug',
					'meta_value'     => $slug,
				)
			);
			if ( ! empty( $dup_tenant ) ) {
				return new WP_Error( 'kk_slug_taken', 'این آدرس ساب‌دامین قبلاً انتخاب شده است.', array( 'status' => 409 ) );
			}
		}

		$invite_root_id = 0;
		$branch_label   = '';
		if ( 'manager' === $role && ! empty( $body['branchInviteCode'] ) ) {
			$invite_code = strtoupper( preg_replace( '/[^A-Za-z0-9-]/', '', sanitize_text_field( (string) $body['branchInviteCode'] ) ) );
			if ( '' !== $invite_code ) {
				$invite_roots = get_posts(
					array(
						'post_type'      => 'kk_tenant',
						'post_status'    => 'publish',
						'posts_per_page' => 1,
						'meta_query'     => array(
							array(
								'key'   => '_kk_branch_invite_code',
								'value' => $invite_code,
							),
						),
					)
				);
				if ( empty( $invite_roots ) || '' !== trim( (string) get_post_meta( $invite_roots[0]->ID, '_kk_parent_tenant_id', true ) ) ) {
					return new WP_Error( 'kk_invalid_invite_code', 'کد دعوت برند واردشده معتبر نیست یا برند مادر فعال نیست.', array( 'status' => 422 ) );
				}
				$invite_root_id = (int) $invite_roots[0]->ID;
				$branch_label   = mb_substr( sanitize_text_field( (string) ( $body['branchLabel'] ?? '' ) ), 0, 60 );
			}
		}

		$wp_role = 'manager' === $role ? 'kk_manager' : 'kk_customer';
		$user_id = wp_create_user( $phone, $password, $phone . '@users.keykhalie.ir' );
		if ( is_wp_error( $user_id ) ) {
			return $user_id;
		}

		wp_update_user(
			array(
				'ID'           => $user_id,
				'display_name' => $name,
				'role'         => $wp_role,
			)
		);
		update_user_meta( $user_id, '_kk_phone', $phone );

		$actor_uid  = 'wp-' . $user_id;
		$tenant_out = null;

		if ( 'manager' === $role ) {
			$biz_name = sanitize_text_field( (string) ( $body['businessName'] ?? 'کسب‌وکار جدید' ) );
			$cat_id   = sanitize_text_field( (string) ( $body['categoryId'] ?? 'cat-barber' ) );
			$province = sanitize_text_field( (string) ( $body['province'] ?? 'تهران' ) );
			$city     = sanitize_text_field( (string) ( $body['city'] ?? 'تهران' ) );
			$neigh    = sanitize_text_field( (string) ( $body['neighborhood'] ?? 'مرکز شهر' ) );
			$address  = sanitize_text_field( (string) ( $body['address'] ?? 'تکمیل آدرس از پنل مدیر' ) );
			$tagline  = sanitize_text_field( (string) ( $body['tagline'] ?? 'رزرو آنلاین سریع و بدون معطلی' ) );

			$tenant_post_id = wp_insert_post(
				array(
					'post_type'    => 'kk_tenant',
					'post_status'  => 'publish',
					'post_title'   => $biz_name,
					'post_content' => 'صفحه اختصاصی کسب‌وکار در پلتفرم کی خالیه.',
					'post_author'  => $user_id,
				),
				true
			);

			if ( ! is_wp_error( $tenant_post_id ) ) {
				$tenant_id = 'wp-tenant-' . $tenant_post_id;
				update_post_meta( $tenant_post_id, '_kk_slug', $slug );
				update_post_meta( $tenant_post_id, '_kk_tagline', $tagline );
				update_post_meta( $tenant_post_id, '_kk_category_id', $cat_id );
				update_post_meta( $tenant_post_id, '_kk_plan_id', 'free' );
				update_post_meta( $tenant_post_id, '_kk_owner_user_id', $actor_uid );
				update_post_meta( $tenant_post_id, '_kk_province', $province );
				update_post_meta( $tenant_post_id, '_kk_city', $city );
				update_post_meta( $tenant_post_id, '_kk_neighborhood', $neigh );
				update_post_meta( $tenant_post_id, '_kk_address', $address );
				update_post_meta( $tenant_post_id, '_kk_phone', $phone );
				update_post_meta( $tenant_post_id, '_kk_slot_interval', 30 );
				update_post_meta( $tenant_post_id, '_kk_buffer_minutes', 0 );
				update_post_meta( $tenant_post_id, '_kk_working_days', wp_json_encode( KK_WP_Sync::default_working_days(), JSON_UNESCAPED_UNICODE ) );
				update_post_meta( $tenant_post_id, '_kk_is_active', '1' );
				if ( $invite_root_id > 0 ) {
					update_post_meta( $tenant_post_id, '_kk_business_structure', 'multi_branch' );
					update_post_meta( $tenant_post_id, '_kk_parent_tenant_id', 'wp-tenant-' . $invite_root_id );
					update_post_meta( $tenant_post_id, '_kk_branch_link_status', 'pending' );
					update_post_meta( $tenant_post_id, '_kk_is_primary_branch', '0' );
					if ( '' !== $branch_label ) {
						update_post_meta( $tenant_post_id, '_kk_branch_label', $branch_label );
					}
				}
				update_user_meta( $user_id, '_kk_tenant_id', $tenant_id );

				global $wpdb;
				$wpdb->insert(
					$wpdb->prefix . 'kk_tenant_memberships',
					array(
						'tenant_id'  => $tenant_id,
						'user_id'    => $actor_uid,
						'role'       => 'owner',
						'created_at' => current_time( 'mysql', true ),
					),
					array( '%s', '%s', '%s', '%s' )
				);

				$wpdb->insert(
					$wpdb->prefix . 'kk_resources',
					array(
						'tenant_id'  => $tenant_id,
						'name'       => 'پذیرش اصلی ' . $biz_name,
						'kind'       => 'staff',
						'capacity'   => 1,
						'is_active'  => 1,
						'created_at' => current_time( 'mysql', true ),
					),
					array( '%s', '%s', '%s', '%d', '%d', '%s' )
				);

				$tenant_out = KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) );
			}
		}

		$wp_user = get_user_by( 'id', $user_id );
		return new WP_REST_Response(
			array(
				'ok'     => true,
				'user'   => self::serialize_user( $wp_user ),
				'tenant' => $tenant_out,
			),
			201
		);
	}

	public static function handle_me( WP_REST_Request $request ) {
		$actor = KK_Security::get_actor_context( $request );
		if ( ! $actor['authenticated'] ) {
			return new WP_Error( 'kk_unauthorized', 'احراز هویت انجام نشده است.', array( 'status' => 401 ) );
		}

		if ( 0 === strpos( $actor['user_id'], 'wp-' ) ) {
			$wp_uid  = absint( substr( $actor['user_id'], 3 ) );
			$wp_user = get_user_by( 'id', $wp_uid );
			if ( $wp_user instanceof WP_User ) {
				return rest_ensure_response( array( 'user' => self::serialize_user( $wp_user ) ) );
			}
		}

		return rest_ensure_response(
			array(
				'user' => array(
					'id'   => $actor['user_id'],
					'role' => $actor['role'],
				),
			)
		);
	}

	public static function handle_logout(): WP_REST_Response {
		if ( is_user_logged_in() ) {
			wp_logout();
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function serialize_user( WP_User $user ): array {
		$role = 'customer';
		if ( user_can( $user, 'manage_options' ) ) {
			$role = 'admin';
		} elseif ( in_array( 'kk_manager', (array) $user->roles, true ) || user_can( $user, 'edit_posts' ) ) {
			$role = 'manager';
		}

		$phone      = (string) get_user_meta( $user->ID, '_kk_phone', true ) ?: $user->user_login;
		$tenant_id  = (string) get_user_meta( $user->ID, '_kk_tenant_id', true );
		$raw_tids   = get_user_meta( $user->ID, '_kk_tenant_ids', true );
		$tenant_ids = is_array( $raw_tids )
			? array_values( array_filter( array_map( 'sanitize_text_field', $raw_tids ) ) )
			: array();
		if ( '' !== $tenant_id && ! in_array( $tenant_id, $tenant_ids, true ) ) {
			array_unshift( $tenant_ids, $tenant_id );
		}
		if ( '' === $tenant_id && ! empty( $tenant_ids ) ) {
			$tenant_id = $tenant_ids[0];
		}

		$out = array(
			'id'           => 'wp-' . $user->ID,
			'name'         => sanitize_text_field( $user->display_name ?: $user->user_login ),
			'phone'        => sanitize_text_field( $phone ),
			'email'        => sanitize_email( $user->user_email ),
			'passwordHash' => '', // Never expose password hashes over REST
			'role'         => $role,
			'createdAt'    => mysql2date( 'c', $user->user_registered ) ?: gmdate( 'c' ),
		);
		if ( '' !== $tenant_id ) {
			$out['tenantId'] = $tenant_id;
		}
		if ( ! empty( $tenant_ids ) ) {
			$out['tenantIds'] = $tenant_ids;
		}
		return $out;
	}

	public static function normalize_phone( string $raw ): string {
		$persian = array( '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹' );
		$arabic  = array( '٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩' );
		$latin   = array( '0', '1', '2', '3', '4', '5', '6', '7', '8', '9' );
		$clean   = str_replace( $persian, $latin, $raw );
		$clean   = str_replace( $arabic, $latin, $clean );
		return preg_replace( '/\s+|-/', '', trim( $clean ) );
	}
}
