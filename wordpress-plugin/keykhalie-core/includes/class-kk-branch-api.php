<?php
/**
 * Multi-Branch & Custom Role Permissions REST API (/wp-json/kk/v1/tenants/{id}/branch-meta)
 * Kept modular outside class-kk-rest-api.php to maintain strict file size and RBAC boundaries.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Branch_API {

	const NAMESPACE = 'kk/v1';

	public static function init(): void {
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	public static function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/branch-meta',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_update_branch_meta' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/branches',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_create_child_branch' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/invite-code',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_generate_invite_code' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/link-branch',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_request_branch_link' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/branch-link',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_review_branch_link' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/verify',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_toggle_verified' ),
				'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/members',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_branch_members' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_upsert_branch_member' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/members/(?P<userId>[a-zA-Z0-9_-]+)',
			array(
				'methods'             => WP_REST_Server::DELETABLE,
				'callback'            => array( __CLASS__, 'handle_remove_branch_member' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/sync-branches',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_sync_branches' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/admin/tenants/(?P<id>[a-zA-Z0-9_-]+)/branch-governance',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_admin_branch_governance' ),
				'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9_-]+)/health',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'handle_tenant_health' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/admin/tenants/(?P<id>[a-zA-Z0-9_-]+)/audit-logs',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'handle_tenant_audit_logs' ),
				'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
			)
		);
	}

	private static function resolve_root_tenant_post_id( int $tenant_post_id ): int {
		$current = $tenant_post_id;
		$visited = array();
		while ( $current > 0 && ! in_array( $current, $visited, true ) ) {
			$visited[]  = $current;
			$parent_raw = trim( (string) get_post_meta( $current, '_kk_parent_tenant_id', true ) );
			if ( '' === $parent_raw ) {
				break;
			}
			$parent_id = KK_Booking_Engine::resolve_tenant_post_id( $parent_raw );
			if ( $parent_id <= 0 || 'kk_tenant' !== get_post_type( $parent_id ) ) {
				break;
			}
			$current = $parent_id;
		}
		return $current;
	}

	private static function has_active_child_branches( int $root_post_id ): bool {
		$canonical_id = 'wp-tenant-' . $root_post_id;
		$children     = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => array( 'publish', 'pending', 'draft', 'private' ),
				'posts_per_page' => 50,
				'meta_query'     => array(
					array(
						'key'     => '_kk_parent_tenant_id',
						'value'   => array( $canonical_id, (string) $root_post_id ),
						'compare' => 'IN',
					),
				),
			)
		);

		foreach ( $children as $child ) {
			if ( (int) $child->ID === $root_post_id ) {
				continue;
			}
			$link_status = sanitize_key( (string) get_post_meta( $child->ID, '_kk_branch_link_status', true ) );
			if ( 'rejected' !== $link_status ) {
				return true;
			}
		}

		return false;
	}

	public static function handle_update_branch_meta( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );

		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error(
				'kk_forbidden_branch_meta',
				'فقط مالک کل برند یا مدیر اصلی پلتفرم مجاز به تغییر ساختار شعبه و تعریف نقش‌هاست.',
				array( 'status' => 403 )
			);
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'داده‌های ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}

		if ( isset( $body['businessStructure'] ) ) {
			$next_structure = sanitize_key( (string) $body['businessStructure'] );
			if ( ! in_array( $next_structure, array( 'single', 'multi_branch' ), true ) ) {
				return new WP_Error( 'kk_invalid_structure', 'نوع ساختار کسب‌وکار نامعتبر است.', array( 'status' => 400 ) );
			}

			if ( 'single' === $next_structure ) {
				$parent_raw = trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) );
				if ( '' !== $parent_raw ) {
					return new WP_Error(
						'kk_child_branch_cannot_revert',
						'این شعبه زیرمجموعه یک برند است و تا زمان جداسازی نمی‌تواند به تک‌شعبه‌ای برگردد.',
						array( 'status' => 409 )
					);
				}
				if ( self::has_active_child_branches( $tenant_post_id ) ) {
					return new WP_Error(
						'kk_has_child_branches',
						'برای بازگشت به حالت تک‌شعبه‌ای ابتدا باید شعب زیرمجموعه را جدا یا غیرفعال کنید.',
						array( 'status' => 409 )
					);
				}
			}

			update_post_meta( $tenant_post_id, '_kk_business_structure', $next_structure );
			if ( 'multi_branch' === $next_structure && '' === trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) ) ) {
				update_post_meta( $tenant_post_id, '_kk_is_primary_branch', '1' );
			}
		}

		if ( array_key_exists( 'branchLabel', $body ) ) {
			$label = mb_substr( sanitize_text_field( (string) $body['branchLabel'] ), 0, 60 );
			update_post_meta( $tenant_post_id, '_kk_branch_label', $label );
		}

		if ( isset( $body['roleDefinitions'] ) && is_array( $body['roleDefinitions'] ) ) {
			$root_post_id = self::resolve_root_tenant_post_id( $tenant_post_id );
			$root_role    = KK_Security::get_actor_tenant_role( $actor, $root_post_id );
			if ( ! in_array( $root_role, array( 'admin', 'owner' ), true ) ) {
				return new WP_Error(
					'kk_forbidden_role_definitions',
					'تنها مالک برند یا ادمین پلتفرم مجاز به تنظیم نقش‌های سفارشی است.',
					array( 'status' => 403 )
				);
			}
			$clean_roles = KK_WP_Sync::sanitize_role_definitions( $body['roleDefinitions'], 'brand' );
			update_post_meta(
				$root_post_id,
				'_kk_role_definitions',
				wp_json_encode( $clean_roles, JSON_UNESCAPED_UNICODE )
			);
		}

		KK_Security::write_audit_log(
			$actor,
			'update_branch_meta',
			'tenant',
			'wp-tenant-' . $tenant_post_id,
			'Multi-branch structure or role definitions updated'
		);

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) ),
			)
		);
	}

	public static function handle_create_child_branch( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$root_post_id = self::resolve_root_tenant_post_id( $tenant_post_id );
		$actor        = KK_Security::get_actor_context( $request );
		$actor_role   = KK_Security::get_actor_tenant_role( $actor, $root_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error(
				'kk_forbidden_create_branch',
				'فقط مالک کل برند یا مدیر پلتفرم مجاز به ثبت شعبه جدید است.',
				array( 'status' => 403 )
			);
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'داده‌های ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}

		$branch_label = mb_substr( sanitize_text_field( (string) ( $body['branchLabel'] ?? '' ) ), 0, 60 );
		$branch_name  = mb_substr( sanitize_text_field( (string) ( $body['name'] ?? '' ) ), 0, 80 );
		$slug         = sanitize_title( (string) ( $body['slug'] ?? '' ) );
		$province     = sanitize_text_field( (string) ( $body['province'] ?? '' ) );
		$city         = sanitize_text_field( (string) ( $body['city'] ?? '' ) );
		$neighborhood = sanitize_text_field( (string) ( $body['neighborhood'] ?? '' ) );
		$address      = sanitize_text_field( (string) ( $body['address'] ?? '' ) );
		$phone        = sanitize_text_field( (string) ( $body['phone'] ?? '' ) );
		$clone_svcs   = ! empty( $body['cloneServices'] );
		$clone_res    = ! empty( $body['cloneResources'] );
		$clone_days   = ! array_key_exists( 'cloneWorkingDays', $body ) || ! empty( $body['cloneWorkingDays'] );
		$mgr_phone    = self::normalize_iran_phone( (string) ( $body['managerPhone'] ?? '' ) );

		$assigned_manager = null;
		if ( preg_match( '/^09\d{9}$/', $mgr_phone ) ) {
			$assigned_manager = self::resolve_target_wp_user( '', $mgr_phone );
			if ( ! $assigned_manager ) {
				return new WP_Error( 'kk_manager_not_found', 'کاربری با شماره موبایل مدیر شعبه در سیستم یافت نشد.', array( 'status' => 404 ) );
			}
		}

		if ( mb_strlen( $branch_label ) < 2 || mb_strlen( $branch_name ) < 2 || mb_strlen( $neighborhood ) < 2 ) {
			return new WP_Error( 'kk_validation', 'عنوان شعبه، نام صفحه و محله همگی باید حداقل ۲ کاراکتر باشند.', array( 'status' => 422 ) );
		}

		$reserved_slugs = array( 'www', 'kk', 'api', 'admin', 'mail', 'cdn', 'support', 'login', 'register', 'auth', 'dashboard', 'plans', 'about', 'contact', 'business', 'businesses' );
		if ( ! preg_match( '/^[a-z0-9][a-z0-9-]{2,31}$/', $slug ) || in_array( $slug, $reserved_slugs, true ) ) {
			return new WP_Error( 'kk_invalid_slug', 'شناسه انگلیسی شعبه باید ۳ تا ۳۲ کاراکتر حروف کوچک انگلیسی یا خط تیره باشد.', array( 'status' => 422 ) );
		}

		$dup = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => array( 'publish', 'pending', 'draft', 'private' ),
				'posts_per_page' => 1,
				'meta_key'       => '_kk_slug',
				'meta_value'     => $slug,
			)
		);
		if ( ! empty( $dup ) ) {
			return new WP_Error( 'kk_slug_taken', 'این شناسه انگلیسی قبلاً برای صفحه دیگری ثبت شده است.', array( 'status' => 409 ) );
		}

		$root_post  = get_post( $root_post_id );
		$owner_uid  = sanitize_text_field( (string) get_post_meta( $root_post_id, '_kk_owner_user_id', true ) ?: $actor['user_id'] );
		$cat_id     = sanitize_text_field( (string) get_post_meta( $root_post_id, '_kk_category_id', true ) ?: 'cat-barber' );
		$plan_id    = sanitize_text_field( (string) get_post_meta( $root_post_id, '_kk_plan_id', true ) ?: 'free' );
		$root_canon = 'wp-tenant-' . $root_post_id;

		$child_post_id = wp_insert_post(
			array(
				'post_type'    => 'kk_tenant',
				'post_status'  => 'publish',
				'post_title'   => $branch_name,
				'post_content' => $root_post ? $root_post->post_content : '',
				'post_author'  => $root_post ? (int) $root_post->post_author : get_current_user_id(),
			),
			true
		);
		if ( is_wp_error( $child_post_id ) ) {
			return $child_post_id;
		}

		$resolved_province = '' !== $province ? $province : (string) get_post_meta( $root_post_id, '_kk_province', true );
		$resolved_city     = '' !== $city ? $city : (string) get_post_meta( $root_post_id, '_kk_city', true );
		$resolved_address  = '' !== $address ? $address : trim( $resolved_province . '، ' . $resolved_city . '، ' . $neighborhood );
		$resolved_phone    = '' !== $phone ? $phone : (string) get_post_meta( $root_post_id, '_kk_phone', true );

		update_post_meta( $child_post_id, '_kk_slug', $slug );
		update_post_meta( $child_post_id, '_kk_tagline', (string) get_post_meta( $root_post_id, '_kk_tagline', true ) );
		update_post_meta( $child_post_id, '_kk_category_id', $cat_id );
		update_post_meta( $child_post_id, '_kk_plan_id', $plan_id );
		update_post_meta( $child_post_id, '_kk_owner_user_id', $owner_uid );
		update_post_meta( $child_post_id, '_kk_business_structure', 'multi_branch' );
		update_post_meta( $child_post_id, '_kk_parent_tenant_id', $root_canon );
		update_post_meta( $child_post_id, '_kk_branch_label', $branch_label );
		update_post_meta( $child_post_id, '_kk_branch_link_status', 'approved' );
		update_post_meta( $child_post_id, '_kk_is_primary_branch', '0' );
		update_post_meta( $child_post_id, '_kk_province', $resolved_province ?: 'تهران' );
		update_post_meta( $child_post_id, '_kk_city', $resolved_city ?: 'تهران' );
		update_post_meta( $child_post_id, '_kk_neighborhood', $neighborhood );
		update_post_meta( $child_post_id, '_kk_address', $resolved_address );
		update_post_meta( $child_post_id, '_kk_phone', $resolved_phone );
		update_post_meta( $child_post_id, '_kk_instagram', (string) get_post_meta( $root_post_id, '_kk_instagram', true ) );
		update_post_meta( $child_post_id, '_kk_cover_image', (string) get_post_meta( $root_post_id, '_kk_cover_image', true ) );
		update_post_meta( $child_post_id, '_kk_logo_text', (string) get_post_meta( $root_post_id, '_kk_logo_text', true ) );
		update_post_meta( $child_post_id, '_kk_logo_image', (string) get_post_meta( $root_post_id, '_kk_logo_image', true ) );
		update_post_meta( $child_post_id, '_kk_theme_preset_override', (string) get_post_meta( $root_post_id, '_kk_theme_preset_override', true ) );
		update_post_meta( $child_post_id, '_kk_accent_color', (string) get_post_meta( $root_post_id, '_kk_accent_color', true ) );
		update_post_meta( $child_post_id, '_kk_hero_bg_color', (string) get_post_meta( $root_post_id, '_kk_hero_bg_color', true ) );
		update_post_meta( $child_post_id, '_kk_slot_interval', max( 10, absint( get_post_meta( $root_post_id, '_kk_slot_interval', true ) ?: 30 ) ) );
		update_post_meta( $child_post_id, '_kk_buffer_minutes', absint( get_post_meta( $root_post_id, '_kk_buffer_minutes', true ) ) );
		update_post_meta( $child_post_id, '_kk_holiday_dates', (string) get_post_meta( $root_post_id, '_kk_holiday_dates', true ) );
		update_post_meta( $child_post_id, '_kk_working_days', $clone_days ? (string) get_post_meta( $root_post_id, '_kk_working_days', true ) : '' );
		update_post_meta( $child_post_id, '_kk_visible_sections', (string) get_post_meta( $root_post_id, '_kk_visible_sections', true ) );
		update_post_meta( $child_post_id, '_kk_is_active', '1' );

		update_post_meta( $root_post_id, '_kk_business_structure', 'multi_branch' );
		update_post_meta( $root_post_id, '_kk_is_primary_branch', '1' );

		$child_canon = 'wp-tenant-' . $child_post_id;
		global $wpdb;
		$wpdb->insert(
			$wpdb->prefix . 'kk_tenant_memberships',
			array(
				'tenant_id'  => $child_canon,
				'user_id'    => $owner_uid,
				'role'       => 'owner',
				'created_at' => current_time( 'mysql', true ),
			),
			array( '%s', '%s', '%s', '%s' )
		);

		$cloned_res_count = 0;
		if ( $clone_res ) {
			$res_tbl  = $wpdb->prefix . 'kk_resources';
			$root_res = $wpdb->get_results(
				$wpdb->prepare(
					"SELECT name, kind, capacity FROM {$res_tbl} WHERE tenant_id IN (%s, %s) AND is_active = 1",
					$root_canon,
					(string) $root_post_id
				),
				ARRAY_A
			);
			if ( is_array( $root_res ) ) {
				foreach ( $root_res as $rrow ) {
					$wpdb->insert(
						$res_tbl,
						array(
							'tenant_id'  => $child_canon,
							'name'       => sanitize_text_field( (string) ( $rrow['name'] ?? '' ) ),
							'kind'       => sanitize_key( (string) ( $rrow['kind'] ?? 'staff' ) ),
							'capacity'   => max( 1, absint( $rrow['capacity'] ?? 1 ) ),
							'is_active'  => 1,
							'created_at' => current_time( 'mysql', true ),
						),
						array( '%s', '%s', '%s', '%d', '%d', '%s' )
					);
					$cloned_res_count++;
				}
			}
		}

		if ( 0 === $cloned_res_count ) {
			$wpdb->insert(
				$wpdb->prefix . 'kk_resources',
				array(
					'tenant_id'  => $child_canon,
					'name'       => $branch_label . ' (ظرفیت اصلی)',
					'kind'       => 'staff',
					'capacity'   => 1,
					'is_active'  => 1,
					'created_at' => current_time( 'mysql', true ),
				),
				array( '%s', '%s', '%s', '%d', '%d', '%s' )
			);
		}

		if ( $assigned_manager instanceof WP_User && ! user_can( $assigned_manager, 'manage_options' ) ) {
			$mgr_uid = 'wp-' . (string) $assigned_manager->ID;
			if ( $mgr_uid !== $owner_uid ) {
				$default_mgr_perms = array(
					'tab:overview',
					'tab:appointments',
					'tab:customers',
					'tab:spaces',
					'tab:services',
					'tab:hours',
					'tab:profile',
					'tab:gallery',
					'tab:contact',
					'tab:qr',
					'tab:tickets',
					'action:manage_appointments',
					'action:edit_catalog',
				);
				$wpdb->insert(
					$wpdb->prefix . 'kk_tenant_memberships',
					array(
						'tenant_id'        => $child_canon,
						'user_id'          => $mgr_uid,
						'role'             => 'manager',
						'role_id'          => 'manager',
						'permissions_json' => wp_json_encode( $default_mgr_perms, JSON_UNESCAPED_UNICODE ),
						'branch_label'     => 'مدیر شعبه',
						'created_at'       => current_time( 'mysql', true ),
					),
					array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
				);
				$mgr_tenants   = get_user_meta( $assigned_manager->ID, '_kk_tenant_ids', true );
				$mgr_tenants   = is_array( $mgr_tenants ) ? $mgr_tenants : array();
				$mgr_tenants[] = $child_canon;
				update_user_meta( $assigned_manager->ID, '_kk_tenant_ids', array_values( array_unique( $mgr_tenants ) ) );
				if ( '' === (string) get_user_meta( $assigned_manager->ID, '_kk_tenant_id', true ) ) {
					update_user_meta( $assigned_manager->ID, '_kk_tenant_id', $child_canon );
				}
				if ( ! in_array( 'kk_manager', (array) $assigned_manager->roles, true ) && ! user_can( $assigned_manager, 'edit_posts' ) && wp_roles()->is_role( 'kk_manager' ) ) {
					$assigned_manager->set_role( 'kk_manager' );
				}
			}
		}

		if ( $clone_svcs ) {
			$root_services = get_posts(
				array(
					'post_type'      => 'kk_service',
					'post_status'    => 'publish',
					'posts_per_page' => 100,
					'meta_query'     => array(
						array(
							'key'     => '_kk_tenant_id',
							'value'   => array( $root_canon, (string) $root_post_id ),
							'compare' => 'IN',
						),
					),
				)
			);
			foreach ( $root_services as $src_svc ) {
				if ( '0' === (string) get_post_meta( $src_svc->ID, '_kk_is_active', true ) ) {
					continue;
				}
				$new_svc_id = wp_insert_post(
					array(
						'post_type'    => 'kk_service',
						'post_status'  => 'publish',
						'post_title'   => $src_svc->post_title,
						'post_content' => $src_svc->post_content,
					),
					true
				);
				if ( ! is_wp_error( $new_svc_id ) ) {
					update_post_meta( $new_svc_id, '_kk_tenant_id', $child_canon );
					update_post_meta( $new_svc_id, '_kk_duration_minutes', absint( get_post_meta( $src_svc->ID, '_kk_duration_minutes', true ) ?: 30 ) );
					update_post_meta( $new_svc_id, '_kk_duration_note', (string) get_post_meta( $src_svc->ID, '_kk_duration_note', true ) );
					update_post_meta( $new_svc_id, '_kk_price', absint( get_post_meta( $src_svc->ID, '_kk_price', true ) ) );
					update_post_meta( $new_svc_id, '_kk_deposit_percent', absint( get_post_meta( $src_svc->ID, '_kk_deposit_percent', true ) ) );
					update_post_meta( $new_svc_id, '_kk_free_cancel_hours', absint( get_post_meta( $src_svc->ID, '_kk_free_cancel_hours', true ) ) );
					update_post_meta( $new_svc_id, '_kk_no_show_penalty_percent', absint( get_post_meta( $src_svc->ID, '_kk_no_show_penalty_percent', true ) ) );
					update_post_meta( $new_svc_id, '_kk_is_active', '1' );
				}
			}
		}

		KK_Security::write_audit_log( $actor, 'create_child_branch', 'tenant', $child_canon, 'Created child branch under ' . $root_canon );

		return new WP_REST_Response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $child_post_id ) ),
			),
			201
		);
	}

	public static function handle_generate_invite_code( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$root_post_id = self::resolve_root_tenant_post_id( $tenant_post_id );
		$actor        = KK_Security::get_actor_context( $request );
		$actor_role   = KK_Security::get_actor_tenant_role( $actor, $root_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error( 'kk_forbidden_invite', 'فقط مالک برند یا ادمین مجاز به صدور کد دعوت شعبه است.', array( 'status' => 403 ) );
		}

		$code = KK_Security::generate_code( 'KKB-', 6 );
		update_post_meta( $root_post_id, '_kk_branch_invite_code', $code );
		update_post_meta( $root_post_id, '_kk_business_structure', 'multi_branch' );
		update_post_meta( $root_post_id, '_kk_is_primary_branch', '1' );

		KK_Security::write_audit_log( $actor, 'generate_branch_invite', 'tenant', 'wp-tenant-' . $root_post_id, 'Generated branch invite code' );

		return rest_ensure_response(
			array(
				'ok'         => true,
				'inviteCode' => $code,
			)
		);
	}

	public static function handle_request_branch_link( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error( 'kk_forbidden_link', 'فقط مالک مجموعه مجاز به ثبت درخواست اتصال است.', array( 'status' => 403 ) );
		}

		$existing_parent = trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) );
		$existing_status = sanitize_key( (string) get_post_meta( $tenant_post_id, '_kk_branch_link_status', true ) );
		if ( '' !== $existing_parent && 'rejected' !== $existing_status ) {
			return new WP_Error( 'kk_already_linked', 'این مجموعه قبلاً به یک برند متصل شده است.', array( 'status' => 409 ) );
		}
		if ( self::has_active_child_branches( $tenant_post_id ) ) {
			return new WP_Error( 'kk_has_children', 'شعبه مرکزی دارای زیرمجموعه نمی‌تواند به برند دیگری متصل شود.', array( 'status' => 409 ) );
		}

		$body             = $request->get_json_params();
		$invite_code      = is_array( $body ) ? strtoupper( preg_replace( '/[^A-Za-z0-9-]/', '', sanitize_text_field( (string) ( $body['inviteCode'] ?? '' ) ) ) ) : '';
		$parent_raw_param = is_array( $body ) ? sanitize_text_field( (string) ( $body['parentTenantId'] ?? '' ) ) : '';
		$root_post_id     = 0;

		if ( strlen( $invite_code ) >= 4 ) {
			$roots = get_posts(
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
			if ( empty( $roots ) ) {
				return new WP_Error( 'kk_invite_not_found', 'برندی با این کد دعوت یافت نشد.', array( 'status' => 404 ) );
			}
			$root_post_id = (int) $roots[0]->ID;
		} elseif ( '' !== $parent_raw_param ) {
			$candidate_id = KK_Booking_Engine::resolve_tenant_post_id( $parent_raw_param );
			if ( $candidate_id <= 0 || 'kk_tenant' !== get_post_type( $candidate_id ) ) {
				return new WP_Error( 'kk_parent_not_found', 'برند مادر انتخاب‌شده یافت نشد.', array( 'status' => 404 ) );
			}
			$root_post_id = $candidate_id;
		} else {
			return new WP_Error( 'kk_invalid_invite', 'کد دعوت معتبر یا شناسه برند مادر را ارسال کنید.', array( 'status' => 422 ) );
		}

		if ( $root_post_id === $tenant_post_id || '' !== trim( (string) get_post_meta( $root_post_id, '_kk_parent_tenant_id', true ) ) ) {
			return new WP_Error( 'kk_invalid_target_brand', 'برند مقصد نامعتبر است.', array( 'status' => 422 ) );
		}

		update_post_meta( $tenant_post_id, '_kk_parent_tenant_id', 'wp-tenant-' . $root_post_id );
		update_post_meta( $tenant_post_id, '_kk_business_structure', 'multi_branch' );
		update_post_meta( $tenant_post_id, '_kk_branch_link_status', 'pending' );
		update_post_meta( $tenant_post_id, '_kk_is_primary_branch', '0' );
		if ( is_array( $body ) && ! empty( $body['branchLabel'] ) ) {
			update_post_meta( $tenant_post_id, '_kk_branch_label', mb_substr( sanitize_text_field( (string) $body['branchLabel'] ), 0, 60 ) );
		}

		KK_Security::write_audit_log( $actor, 'request_branch_link', 'tenant', 'wp-tenant-' . $tenant_post_id, 'Requested link to wp-tenant-' . $root_post_id );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) ),
			)
		);
	}

	public static function handle_review_branch_link( WP_REST_Request $request ) {
		$raw_id        = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$child_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $child_post_id <= 0 || 'kk_tenant' !== get_post_type( $child_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$parent_raw = trim( (string) get_post_meta( $child_post_id, '_kk_parent_tenant_id', true ) );
		if ( '' === $parent_raw ) {
			return new WP_Error( 'kk_not_linked', 'این کسب‌وکار به برندی متصل نیست.', array( 'status' => 409 ) );
		}

		$body     = $request->get_json_params();
		$decision = is_array( $body ) ? sanitize_key( (string) ( $body['decision'] ?? '' ) ) : '';
		if ( ! in_array( $decision, array( 'approved', 'rejected', 'unlink' ), true ) ) {
			return new WP_Error( 'kk_invalid_decision', 'تصمیم ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}

		$parent_post_id = KK_Booking_Engine::resolve_tenant_post_id( $parent_raw );
		$actor          = KK_Security::get_actor_context( $request );
		$root_role      = $parent_post_id > 0 ? KK_Security::get_actor_tenant_role( $actor, $parent_post_id ) : null;
		$child_role     = KK_Security::get_actor_tenant_role( $actor, $child_post_id );

		if ( 'unlink' === $decision ) {
			if ( ! in_array( $root_role, array( 'admin', 'owner' ), true ) && ! in_array( $child_role, array( 'admin', 'owner' ), true ) ) {
				return new WP_Error( 'kk_forbidden_unlink', 'مجوز جداسازی این شعبه را ندارید.', array( 'status' => 403 ) );
			}
			delete_post_meta( $child_post_id, '_kk_parent_tenant_id' );
			delete_post_meta( $child_post_id, '_kk_branch_link_status' );
			delete_post_meta( $child_post_id, '_kk_is_primary_branch' );
			update_post_meta( $child_post_id, '_kk_business_structure', 'single' );
		} else {
			if ( ! in_array( $root_role, array( 'admin', 'owner' ), true ) ) {
				return new WP_Error( 'kk_forbidden_review_branch', 'فقط مالک برند یا ادمین می‌تواند درخواست اتصال شعبه را بررسی کند.', array( 'status' => 403 ) );
			}
			update_post_meta( $child_post_id, '_kk_branch_link_status', $decision );
			if ( 'approved' === $decision && $parent_post_id > 0 ) {
				update_post_meta( $child_post_id, '_kk_business_structure', 'multi_branch' );
				update_post_meta( $parent_post_id, '_kk_business_structure', 'multi_branch' );
				update_post_meta( $parent_post_id, '_kk_is_primary_branch', '1' );
			}
		}

		KK_Security::write_audit_log( $actor, 'review_branch_link_' . $decision, 'tenant', 'wp-tenant-' . $child_post_id, 'Updated branch link status' );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $child_post_id ) ),
			)
		);
	}

	public static function handle_toggle_verified( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$body     = $request->get_json_params();
		$verified = is_array( $body ) && ! empty( $body['isVerifiedByAdmin'] );
		update_post_meta( $tenant_post_id, '_kk_is_verified_by_admin', $verified ? '1' : '0' );

		$actor = KK_Security::get_actor_context( $request );
		KK_Security::write_audit_log( $actor, 'toggle_tenant_verified', 'tenant', 'wp-tenant-' . $tenant_post_id, $verified ? 'Verified by admin' : 'Verification removed' );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) ),
			)
		);
	}

	private static function normalize_iran_phone( string $raw ): string {
		$persian = array( '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩' );
		$latin   = array( '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9' );
		$digits  = preg_replace( '/\D/', '', str_replace( $persian, $latin, $raw ) );
		if ( is_string( $digits ) && 12 === strlen( $digits ) && 0 === strpos( $digits, '98' ) ) {
			$digits = '0' . substr( $digits, 2 );
		} elseif ( is_string( $digits ) && 10 === strlen( $digits ) && 0 === strpos( $digits, '9' ) ) {
			$digits = '0' . $digits;
		}
		return is_string( $digits ) ? $digits : '';
	}

	private static function resolve_target_wp_user( string $user_id, string $phone ): ?WP_User {
		$clean_uid = sanitize_text_field( $user_id );
		if ( '' !== $clean_uid && preg_match( '/^wp-(\d+)$/', $clean_uid, $m ) ) {
			$u = get_user_by( 'id', absint( $m[1] ) );
			if ( $u instanceof WP_User ) {
				return $u;
			}
		}
		$clean_phone = self::normalize_iran_phone( $phone );
		if ( preg_match( '/^09\d{9}$/', $clean_phone ) ) {
			$by_meta = get_users(
				array(
					'meta_key'   => '_kk_phone',
					'meta_value' => $clean_phone,
					'number'     => 1,
				)
			);
			if ( ! empty( $by_meta ) && $by_meta[0] instanceof WP_User ) {
				return $by_meta[0];
			}
			$by_login = get_user_by( 'login', $clean_phone );
			if ( $by_login instanceof WP_User ) {
				return $by_login;
			}
		}
		return null;
	}

	private static function serialize_membership_row( array $row, string $canonical_tenant_id ): array {
		$perms = array();
		if ( ! empty( $row['permissions_json'] ) ) {
			$decoded = json_decode( (string) $row['permissions_json'], true );
			if ( is_array( $decoded ) ) {
				$perms = KK_WP_Sync::sanitize_branch_permissions( $decoded, 'owner' === ( $row['role'] ?? '' ) );
			}
		}
		return array(
			'id'             => 'mem-' . absint( $row['id'] ?? 0 ),
			'userId'         => sanitize_text_field( (string) ( $row['user_id'] ?? '' ) ),
			'tenantId'       => $canonical_tenant_id,
			'role'           => sanitize_key( (string) ( $row['role'] ?? 'staff' ) ),
			'roleId'         => sanitize_key( (string) ( $row['role_id'] ?? $row['role'] ?? 'staff' ) ),
			'customRoleName' => sanitize_text_field( (string) ( $row['branch_label'] ?? '' ) ) ?: null,
			'permissions'    => $perms,
			'createdAt'      => sanitize_text_field( (string) ( $row['created_at'] ?? gmdate( 'c' ) ) ),
		);
	}

	public static function handle_list_branch_members( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( null === $actor_role ) {
			return new WP_Error( 'kk_forbidden_members', 'مجوز مشاهده اعضای این شعبه را ندارید.', array( 'status' => 403 ) );
		}

		global $wpdb;
		$canonical = 'wp-tenant-' . $tenant_post_id;
		$tbl       = $wpdb->prefix . 'kk_tenant_memberships';
		$rows      = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, tenant_id, user_id, role, role_id, permissions_json, branch_label, created_at FROM {$tbl} WHERE tenant_id IN (%s, %s) ORDER BY id ASC",
				$canonical,
				(string) $tenant_post_id
			),
			ARRAY_A
		);

		$members = array();
		if ( is_array( $rows ) ) {
			foreach ( $rows as $row ) {
				$members[] = self::serialize_membership_row( $row, $canonical );
			}
		}

		return rest_ensure_response(
			array(
				'ok'      => true,
				'members' => $members,
			)
		);
	}

	public static function handle_upsert_branch_member( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error( 'kk_forbidden_member_write', 'فقط مالک کل برند یا ادمین می‌تواند اعضای شعبه را تنظیم کند.', array( 'status' => 403 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'داده‌های ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}

		$target_user = self::resolve_target_wp_user(
			(string) ( $body['userId'] ?? '' ),
			(string) ( $body['phone'] ?? '' )
		);
		if ( ! $target_user ) {
			return new WP_Error( 'kk_user_not_found', 'کاربری با این مشخصات در سیستم یافت نشد.', array( 'status' => 404 ) );
		}

		if ( user_can( $target_user, 'manage_options' ) ) {
			return new WP_Error( 'kk_admin_immutable', 'حساب ادمین کل پلتفرم به‌صورت خودکار به همه شعب دسترسی کامل دارد.', array( 'status' => 409 ) );
		}

		$target_uid = 'wp-' . (string) $target_user->ID;
		$role       = sanitize_key( (string) ( $body['role'] ?? 'staff' ) );
		if ( ! in_array( $role, array( 'owner', 'manager', 'staff' ), true ) ) {
			$role = 'staff';
		}
		$role_id          = preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $body['roleId'] ?? $role ) );
		$custom_role_name = mb_substr( sanitize_text_field( (string) ( $body['customRoleName'] ?? '' ) ), 0, 60 );
		$primary_owner    = (string) get_post_meta( $tenant_post_id, '_kk_owner_user_id', true );

		if ( '' !== $primary_owner && $primary_owner === $target_uid && 'owner' !== $role ) {
			return new WP_Error( 'kk_primary_owner_locked', 'نقش مالک اصلی کسب‌وکار قابل تنزل نیست.', array( 'status' => 409 ) );
		}

		$clean_perms = 'owner' === $role
			? array( '*' )
			: ( isset( $body['permissions'] ) && is_array( $body['permissions'] )
				? KK_WP_Sync::sanitize_branch_permissions( $body['permissions'], false )
				: array() );

		global $wpdb;
		$canonical = 'wp-tenant-' . $tenant_post_id;
		$tbl       = $wpdb->prefix . 'kk_tenant_memberships';
		$existing  = $wpdb->get_row(
			$wpdb->prepare(
				"SELECT id, created_at FROM {$tbl} WHERE tenant_id = %s AND user_id = %s LIMIT 1",
				$canonical,
				$target_uid
			),
			ARRAY_A
		);

		$now_mysql  = current_time( 'mysql', true );
		$perms_json = wp_json_encode( $clean_perms, JSON_UNESCAPED_UNICODE );
		if ( $existing ) {
			$wpdb->update(
				$tbl,
				array(
					'role'             => $role,
					'role_id'          => $role_id ?: $role,
					'permissions_json' => $perms_json,
					'branch_label'     => $custom_role_name ?: null,
				),
				array( 'id' => absint( $existing['id'] ) ),
				array( '%s', '%s', '%s', '%s' ),
				array( '%d' )
			);
			$row_id = absint( $existing['id'] );
		} else {
			$wpdb->insert(
				$tbl,
				array(
					'tenant_id'        => $canonical,
					'user_id'          => $target_uid,
					'role'             => $role,
					'role_id'          => $role_id ?: $role,
					'permissions_json' => $perms_json,
					'branch_label'     => $custom_role_name ?: null,
					'created_at'       => $now_mysql,
				),
				array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
			);
			$row_id = absint( $wpdb->insert_id );
		}

		$user_tenants = get_user_meta( $target_user->ID, '_kk_tenant_ids', true );
		$user_tenants = is_array( $user_tenants ) ? $user_tenants : array();
		if ( ! in_array( $canonical, $user_tenants, true ) ) {
			$user_tenants[] = $canonical;
			update_user_meta( $target_user->ID, '_kk_tenant_ids', array_values( array_unique( $user_tenants ) ) );
		}
		if ( '' === (string) get_user_meta( $target_user->ID, '_kk_tenant_id', true ) ) {
			update_user_meta( $target_user->ID, '_kk_tenant_id', $canonical );
		}
		if ( ! in_array( 'kk_manager', (array) $target_user->roles, true ) && ! user_can( $target_user, 'edit_posts' ) && wp_roles()->is_role( 'kk_manager' ) ) {
			$target_user->set_role( 'kk_manager' );
		}

		if ( 'owner' === $role && '' === $primary_owner ) {
			update_post_meta( $tenant_post_id, '_kk_owner_user_id', $target_uid );
		}

		KK_Security::write_audit_log( $actor, 'upsert_branch_member', 'tenant', $canonical, 'Assigned ' . $target_uid . ' as ' . ( $role_id ?: $role ) );

		$saved_row = $wpdb->get_row(
			$wpdb->prepare(
				"SELECT id, tenant_id, user_id, role, role_id, permissions_json, branch_label, created_at FROM {$tbl} WHERE id = %d LIMIT 1",
				$row_id
			),
			ARRAY_A
		);

		return rest_ensure_response(
			array(
				'ok'         => true,
				'membership' => is_array( $saved_row ) ? self::serialize_membership_row( $saved_row, $canonical ) : null,
			)
		);
	}

	public static function handle_remove_branch_member( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$target_uid     = sanitize_text_field( (string) $request->get_param( 'userId' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error( 'kk_forbidden_member_delete', 'فقط مالک کل برند یا ادمین می‌تواند عضو شعبه را حذف کند.', array( 'status' => 403 ) );
		}

		$primary_owner = (string) get_post_meta( $tenant_post_id, '_kk_owner_user_id', true );
		if ( '' !== $primary_owner && $primary_owner === $target_uid ) {
			return new WP_Error( 'kk_primary_owner_locked', 'مالک اصلی کسب‌وکار قابل حذف نیست.', array( 'status' => 409 ) );
		}

		global $wpdb;
		$canonical = 'wp-tenant-' . $tenant_post_id;
		$tbl       = $wpdb->prefix . 'kk_tenant_memberships';
		$wpdb->delete(
			$tbl,
			array(
				'tenant_id' => $canonical,
				'user_id'   => $target_uid,
			),
			array( '%s', '%s' )
		);

		if ( preg_match( '/^wp-(\d+)$/', $target_uid, $m ) ) {
			$wp_uid       = absint( $m[1] );
			$user_tenants = get_user_meta( $wp_uid, '_kk_tenant_ids', true );
			$filtered     = array();
			if ( is_array( $user_tenants ) ) {
				$filtered = array_values(
					array_filter(
						$user_tenants,
						static function ( $tid ) use ( $canonical, $tenant_post_id ) {
							return $tid !== $canonical && (string) $tid !== (string) $tenant_post_id;
						}
					)
				);
				update_user_meta( $wp_uid, '_kk_tenant_ids', $filtered );
			}

			$primary_meta = (string) get_user_meta( $wp_uid, '_kk_tenant_id', true );
			if ( $primary_meta === $canonical || $primary_meta === (string) $tenant_post_id ) {
				if ( ! empty( $filtered ) ) {
					update_user_meta( $wp_uid, '_kk_tenant_id', $filtered[0] );
				} else {
					delete_user_meta( $wp_uid, '_kk_tenant_id' );
				}
			}

			$rem_mem_count = (int) $wpdb->get_var(
				$wpdb->prepare( "SELECT COUNT(*) FROM {$tbl} WHERE user_id = %s", $target_uid )
			);
			$owns_any = get_posts(
				array(
					'post_type'      => 'kk_tenant',
					'post_status'    => array( 'publish', 'pending', 'draft', 'private' ),
					'posts_per_page' => 1,
					'meta_key'       => '_kk_owner_user_id',
					'meta_value'     => $target_uid,
					'fields'         => 'ids',
				)
			);
			if ( empty( $filtered ) && 0 === $rem_mem_count && empty( $owns_any ) && ! user_can( $wp_uid, 'manage_options' ) ) {
				$wp_u = get_user_by( 'id', $wp_uid );
				if ( $wp_u instanceof WP_User && in_array( 'kk_manager', (array) $wp_u->roles, true ) && wp_roles()->is_role( 'kk_customer' ) ) {
					$wp_u->set_role( 'kk_customer' );
				}
			}
		}

		KK_Security::write_audit_log( $actor, 'remove_branch_member', 'tenant', $canonical, 'Removed member ' . $target_uid );

		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_sync_branches( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$source_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $source_post_id <= 0 || 'kk_tenant' !== get_post_type( $source_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'شعبه مبدا یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $source_post_id );
		if ( ! in_array( $actor_role, array( 'admin', 'owner' ), true ) ) {
			return new WP_Error( 'kk_forbidden_sync', 'فقط مالک برند یا ادمین مجاز به همگام‌سازی شعب است.', array( 'status' => 403 ) );
		}

		$body            = $request->get_json_params();
		$raw_targets     = is_array( $body ) && isset( $body['targetTenantIds'] ) && is_array( $body['targetTenantIds'] ) ? $body['targetTenantIds'] : array();
		$sync_services   = is_array( $body ) && ! empty( $body['services'] );
		$sync_hours      = is_array( $body ) && ! empty( $body['workingDays'] );
		if ( ! $sync_services && ! $sync_hours ) {
			return new WP_Error( 'kk_invalid_sync', 'حداقل یکی از موارد خدمات یا ساعات کاری را انتخاب کنید.', array( 'status' => 422 ) );
		}

		$source_root_id = self::resolve_root_tenant_post_id( $source_post_id );
		$source_canon   = 'wp-tenant-' . $source_post_id;
		$source_svcs    = $sync_services
			? get_posts(
				array(
					'post_type'      => 'kk_service',
					'post_status'    => 'publish',
					'posts_per_page' => 100,
					'meta_query'     => array(
						array(
							'key'     => '_kk_tenant_id',
							'value'   => array( $source_canon, (string) $source_post_id ),
							'compare' => 'IN',
						),
					),
				)
			)
			: array();

		$synced_count = 0;
		foreach ( $raw_targets as $raw_tid ) {
			$target_post_id = KK_Booking_Engine::resolve_tenant_post_id( sanitize_text_field( (string) $raw_tid ) );
			if ( $target_post_id <= 0 || $target_post_id === $source_post_id || 'kk_tenant' !== get_post_type( $target_post_id ) ) {
				continue;
			}
			if ( self::resolve_root_tenant_post_id( $target_post_id ) !== $source_root_id ) {
				continue;
			}
			$target_canon = 'wp-tenant-' . $target_post_id;

			if ( $sync_hours ) {
				update_post_meta( $target_post_id, '_kk_working_days', (string) get_post_meta( $source_post_id, '_kk_working_days', true ) );
				update_post_meta( $target_post_id, '_kk_slot_interval', max( 10, absint( get_post_meta( $source_post_id, '_kk_slot_interval', true ) ?: 30 ) ) );
				update_post_meta( $target_post_id, '_kk_buffer_minutes', absint( get_post_meta( $source_post_id, '_kk_buffer_minutes', true ) ) );
			}

			if ( $sync_services && ! empty( $source_svcs ) ) {
				$existing_posts = get_posts(
					array(
						'post_type'      => 'kk_service',
						'post_status'    => 'publish',
						'posts_per_page' => 200,
						'meta_query'     => array(
							array(
								'key'     => '_kk_tenant_id',
								'value'   => array( $target_canon, (string) $target_post_id ),
								'compare' => 'IN',
							),
						),
					)
				);
				$existing_names = array();
				foreach ( $existing_posts as $ep ) {
					$existing_names[ mb_strtolower( trim( $ep->post_title ) ) ] = true;
				}
				foreach ( $source_svcs as $src ) {
					if ( '0' === (string) get_post_meta( $src->ID, '_kk_is_active', true ) ) {
						continue;
					}
					$norm = mb_strtolower( trim( $src->post_title ) );
					if ( isset( $existing_names[ $norm ] ) ) {
						continue;
					}
					$new_id = wp_insert_post(
						array(
							'post_type'    => 'kk_service',
							'post_status'  => 'publish',
							'post_title'   => $src->post_title,
							'post_content' => $src->post_content,
						),
						true
					);
					if ( ! is_wp_error( $new_id ) ) {
						update_post_meta( $new_id, '_kk_tenant_id', $target_canon );
						update_post_meta( $new_id, '_kk_duration_minutes', absint( get_post_meta( $src->ID, '_kk_duration_minutes', true ) ?: 30 ) );
						update_post_meta( $new_id, '_kk_duration_note', (string) get_post_meta( $src->ID, '_kk_duration_note', true ) );
						update_post_meta( $new_id, '_kk_price', absint( get_post_meta( $src->ID, '_kk_price', true ) ) );
						update_post_meta( $new_id, '_kk_deposit_percent', absint( get_post_meta( $src->ID, '_kk_deposit_percent', true ) ) );
						update_post_meta( $new_id, '_kk_free_cancel_hours', absint( get_post_meta( $src->ID, '_kk_free_cancel_hours', true ) ) );
						update_post_meta( $new_id, '_kk_no_show_penalty_percent', absint( get_post_meta( $src->ID, '_kk_no_show_penalty_percent', true ) ) );
						update_post_meta( $new_id, '_kk_is_active', '1' );
						$existing_names[ $norm ] = true;
					}
				}
			}

			$synced_count++;
		}

		if ( 0 === $synced_count ) {
			return new WP_Error( 'kk_no_valid_targets', 'شعبه مقصد معتبری در این برند یافت نشد.', array( 'status' => 422 ) );
		}

		KK_Security::write_audit_log( $actor, 'sync_branches', 'tenant', $source_canon, 'Synced ' . $synced_count . ' sibling branch(es)' );

		return rest_ensure_response(
			array(
				'ok'          => true,
				'syncedCount' => $synced_count,
			)
		);
	}

	public static function handle_admin_branch_governance( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$body   = $request->get_json_params();
		$action = is_array( $body ) ? sanitize_key( (string) ( $body['action'] ?? '' ) ) : '';
		$actor  = KK_Security::get_actor_context( $request );
		$canon  = 'wp-tenant-' . $tenant_post_id;

		if ( 'attach' === $action ) {
			$parent_post_id = KK_Booking_Engine::resolve_tenant_post_id( sanitize_text_field( (string) ( $body['parentTenantId'] ?? '' ) ) );
			if ( $parent_post_id <= 0 || $parent_post_id === $tenant_post_id || 'kk_tenant' !== get_post_type( $parent_post_id ) ) {
				return new WP_Error( 'kk_invalid_parent', 'برند مادر انتخاب‌شده معتبر نیست.', array( 'status' => 422 ) );
			}
			if ( '' !== trim( (string) get_post_meta( $parent_post_id, '_kk_parent_tenant_id', true ) ) ) {
				return new WP_Error( 'kk_parent_is_child', 'شعبه زیرمجموعه نمی‌تواند برند مادر باشد.', array( 'status' => 422 ) );
			}
			if ( self::has_active_child_branches( $tenant_post_id ) ) {
				return new WP_Error( 'kk_has_children', 'این کسب‌وکار خود دارای شعبه زیرمجموعه فعال است.', array( 'status' => 409 ) );
			}
			update_post_meta( $tenant_post_id, '_kk_parent_tenant_id', 'wp-tenant-' . $parent_post_id );
			update_post_meta( $tenant_post_id, '_kk_business_structure', 'multi_branch' );
			update_post_meta( $tenant_post_id, '_kk_branch_link_status', 'approved' );
			update_post_meta( $tenant_post_id, '_kk_is_primary_branch', '0' );
			if ( ! empty( $body['branchLabel'] ) ) {
				update_post_meta( $tenant_post_id, '_kk_branch_label', mb_substr( sanitize_text_field( (string) $body['branchLabel'] ), 0, 60 ) );
			}
			update_post_meta( $parent_post_id, '_kk_business_structure', 'multi_branch' );
			update_post_meta( $parent_post_id, '_kk_is_primary_branch', '1' );
			KK_Security::write_audit_log( $actor, 'admin_branch_attach', 'tenant', $canon, 'Attached to wp-tenant-' . $parent_post_id );
		} elseif ( 'detach' === $action ) {
			delete_post_meta( $tenant_post_id, '_kk_parent_tenant_id' );
			delete_post_meta( $tenant_post_id, '_kk_branch_link_status' );
			delete_post_meta( $tenant_post_id, '_kk_is_primary_branch' );
			update_post_meta( $tenant_post_id, '_kk_business_structure', 'single' );
			KK_Security::write_audit_log( $actor, 'admin_branch_detach', 'tenant', $canon, 'Detached to standalone tenant' );
		} elseif ( 'set_structure' === $action ) {
			$next_structure = 'multi_branch' === sanitize_key( (string) ( $body['businessStructure'] ?? '' ) ) ? 'multi_branch' : 'single';
			if ( 'single' === $next_structure ) {
				if ( '' !== trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) ) ) {
					return new WP_Error( 'kk_child_cannot_revert', 'برای بازگشت به تک‌شعبه‌ای ابتدا شعبه را جدا کنید.', array( 'status' => 409 ) );
				}
				if ( self::has_active_child_branches( $tenant_post_id ) ) {
					return new WP_Error( 'kk_has_children', 'تا زمان وجود شعبه زیرمجموعه فعال، بازگشت به تک‌شعبه‌ای ممکن نیست.', array( 'status' => 409 ) );
				}
			}
			update_post_meta( $tenant_post_id, '_kk_business_structure', $next_structure );
			if ( 'multi_branch' === $next_structure && '' === trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) ) ) {
				update_post_meta( $tenant_post_id, '_kk_is_primary_branch', '1' );
			} else {
				delete_post_meta( $tenant_post_id, '_kk_is_primary_branch' );
			}
			if ( ! empty( $body['branchLabel'] ) ) {
				update_post_meta( $tenant_post_id, '_kk_branch_label', mb_substr( sanitize_text_field( (string) $body['branchLabel'] ), 0, 60 ) );
			}
			KK_Security::write_audit_log( $actor, 'admin_branch_structure', 'tenant', $canon, 'Set structure to ' . $next_structure );
		} elseif ( 'set_owner' === $action ) {
			$target_user = self::resolve_target_wp_user( (string) ( $body['newOwnerUserId'] ?? '' ), '' );
			if ( ! $target_user ) {
				return new WP_Error( 'kk_user_not_found', 'کاربر مالک جدید یافت نشد.', array( 'status' => 404 ) );
			}
			$owner_uid = 'wp-' . (string) $target_user->ID;
			update_post_meta( $tenant_post_id, '_kk_owner_user_id', $owner_uid );
			global $wpdb;
			$tbl      = $wpdb->prefix . 'kk_tenant_memberships';
			$existing = $wpdb->get_var(
				$wpdb->prepare( "SELECT id FROM {$tbl} WHERE tenant_id = %s AND user_id = %s LIMIT 1", $canon, $owner_uid )
			);
			if ( $existing ) {
				$wpdb->update(
					$tbl,
					array(
						'role'             => 'owner',
						'role_id'          => 'owner',
						'permissions_json' => wp_json_encode( array( '*' ), JSON_UNESCAPED_UNICODE ),
					),
					array( 'id' => absint( $existing ) ),
					array( '%s', '%s', '%s' ),
					array( '%d' )
				);
			} else {
				$wpdb->insert(
					$tbl,
					array(
						'tenant_id'        => $canon,
						'user_id'          => $owner_uid,
						'role'             => 'owner',
						'role_id'          => 'owner',
						'permissions_json' => wp_json_encode( array( '*' ), JSON_UNESCAPED_UNICODE ),
						'created_at'       => current_time( 'mysql', true ),
					),
					array( '%s', '%s', '%s', '%s', '%s', '%s' )
				);
			}
			$u_tenants   = get_user_meta( $target_user->ID, '_kk_tenant_ids', true );
			$u_tenants   = is_array( $u_tenants ) ? $u_tenants : array();
			$u_tenants[] = $canon;
			update_user_meta( $target_user->ID, '_kk_tenant_ids', array_values( array_unique( $u_tenants ) ) );
			if ( '' === (string) get_user_meta( $target_user->ID, '_kk_tenant_id', true ) ) {
				update_user_meta( $target_user->ID, '_kk_tenant_id', $canon );
			}
			if ( ! user_can( $target_user, 'manage_options' ) && ! in_array( 'kk_manager', (array) $target_user->roles, true ) && wp_roles()->is_role( 'kk_manager' ) ) {
				$target_user->set_role( 'kk_manager' );
			}
			KK_Security::write_audit_log( $actor, 'admin_branch_set_owner', 'tenant', $canon, 'Transferred owner to ' . $owner_uid );
		} else {
			return new WP_Error( 'kk_invalid_action', 'عملیات مدیریتی نامعتبر است.', array( 'status' => 400 ) );
		}

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) ),
			)
		);
	}

	public static function handle_tenant_health( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$actor      = KK_Security::get_actor_context( $request );
		$actor_role = KK_Security::get_actor_tenant_role( $actor, $tenant_post_id );
		if ( null === $actor_role ) {
			return new WP_Error( 'kk_forbidden_health', 'مجوز بررسی وضعیت این شعبه را ندارید.', array( 'status' => 403 ) );
		}

		$canon  = 'wp-tenant-' . $tenant_post_id;
		$issues = array();

		if ( '0' === (string) get_post_meta( $tenant_post_id, '_kk_is_active', true ) ) {
			$issues[] = array(
				'code'        => 'inactive',
				'severity'    => 'critical',
				'title'       => 'صفحه کسب‌وکار غیرفعال است',
				'description' => 'مشتریان فعلاً امکان مشاهده یا ثبت نوبت در این شعبه را ندارند.',
				'targetTab'   => 'profile',
				'actionLabel' => 'بررسی مشخصات',
			);
		}

		$svc_posts = get_posts(
			array(
				'post_type'      => 'kk_service',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
				'meta_query'     => array(
					array(
						'key'     => '_kk_tenant_id',
						'value'   => array( $canon, (string) $tenant_post_id ),
						'compare' => 'IN',
					),
				),
			)
		);
		$active_svcs = 0;
		foreach ( $svc_posts as $sp ) {
			if ( '0' !== (string) get_post_meta( $sp->ID, '_kk_is_active', true ) ) {
				$active_svcs++;
			}
		}
		if ( 0 === $active_svcs ) {
			$issues[] = array(
				'code'        => 'no_active_services',
				'severity'    => 'critical',
				'title'       => 'هیچ خدمت فعالی ثبت نشده است',
				'description' => 'بدون حداقل یک خدمت فعال، تقویم نوبت‌دهی برای مشتریان باز نمی‌شود.',
				'targetTab'   => 'services',
				'actionLabel' => 'افزودن خدمت',
			);
		}

		global $wpdb;
		$res_tbl    = $wpdb->prefix . 'kk_resources';
		$active_res = (int) $wpdb->get_var(
			$wpdb->prepare(
				"SELECT COUNT(*) FROM {$res_tbl} WHERE tenant_id IN (%s, %s) AND is_active = 1",
				$canon,
				(string) $tenant_post_id
			)
		);
		if ( 0 === $active_res ) {
			$issues[] = array(
				'code'        => 'no_active_resources',
				'severity'    => 'warning',
				'title'       => 'منبع، متخصص یا فضای فعالی تعریف نشده',
				'description' => 'برای کنترل دقیق ظرفیت و تداخل ساعت‌ها حداقل یک متخصص یا فضا فعال کنید.',
				'targetTab'   => 'spaces',
				'actionLabel' => 'مدیریت فضاها',
			);
		}

		$wd_raw    = (string) get_post_meta( $tenant_post_id, '_kk_working_days', true );
		$wd_arr    = json_decode( $wd_raw, true );
		$open_days = 0;
		if ( is_array( $wd_arr ) ) {
			foreach ( $wd_arr as $day ) {
				if ( is_array( $day ) && ! empty( $day['isOpen'] ) ) {
					$open_days++;
				}
			}
		}
		if ( 0 === $open_days ) {
			$issues[] = array(
				'code'        => 'all_days_closed',
				'severity'    => 'critical',
				'title'       => 'تمام روزهای کاری بسته هستند',
				'description' => 'در برنامه هفتگی هیچ روزی برای پذیرش نوبت فعال نیست.',
				'targetTab'   => 'hours',
				'actionLabel' => 'تنظیم ساعات کاری',
			);
		}

		$parent_raw  = trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) );
		$link_status = sanitize_key( (string) get_post_meta( $tenant_post_id, '_kk_branch_link_status', true ) );
		if ( '' !== $parent_raw && 'pending' === $link_status ) {
			$issues[] = array(
				'code'        => 'pending_link',
				'severity'    => 'warning',
				'title'       => 'اتصال شعبه در انتظار تایید است',
				'description' => 'درخواست اتصال این شعبه هنوز بررسی نشده است.',
				'targetTab'   => 'branches',
				'actionLabel' => 'مدیریت شعب',
			);
		} elseif ( '' !== $parent_raw && 'rejected' === $link_status ) {
			$issues[] = array(
				'code'        => 'rejected_link',
				'severity'    => 'warning',
				'title'       => 'درخواست اتصال شعبه رد شده است',
				'description' => 'این صفحه می‌تواند مستقل ادامه دهد یا دوباره با کد دعوت جدید درخواست دهد.',
				'targetTab'   => 'branches',
				'actionLabel' => 'بررسی وضعیت شعبه',
			);
		}

		$critical_count = 0;
		$warning_count  = 0;
		foreach ( $issues as $item ) {
			if ( 'critical' === $item['severity'] ) {
				$critical_count++;
			} else {
				$warning_count++;
			}
		}

		return rest_ensure_response(
			array(
				'ok'            => true,
				'tenantId'      => $canon,
				'isHealthy'     => empty( $issues ),
				'criticalCount' => $critical_count,
				'warningCount'  => $warning_count,
				'issues'        => $issues,
			)
		);
	}

	public static function handle_tenant_audit_logs( WP_REST_Request $request ) {
		$raw_id         = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_post_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_post_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_post_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار مورد نظر یافت نشد.', array( 'status' => 404 ) );
		}

		$limit = absint( $request->get_param( 'limit' ) );
		if ( $limit < 1 ) {
			$limit = 20;
		}
		if ( $limit > 50 ) {
			$limit = 50;
		}

		global $wpdb;
		$canon = 'wp-tenant-' . $tenant_post_id;
		$tbl   = $wpdb->prefix . 'kk_audit_logs';
		$rows  = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, actor_user_id, actor_role, action, target_type, target_id, summary, created_at FROM {$tbl} WHERE target_id IN (%s, %s) ORDER BY id DESC LIMIT %d",
				$canon,
				(string) $tenant_post_id,
				$limit
			),
			ARRAY_A
		);

		$logs = array();
		if ( is_array( $rows ) ) {
			foreach ( $rows as $row ) {
				$actor_uid  = sanitize_text_field( (string) ( $row['actor_user_id'] ?? 'system' ) );
				$actor_name = 'سیستم';
				if ( preg_match( '/^wp-(\d+)$/', $actor_uid, $m ) ) {
					$wp_u = get_user_by( 'id', absint( $m[1] ) );
					if ( $wp_u instanceof WP_User ) {
						$actor_name = sanitize_text_field( $wp_u->display_name ?: $wp_u->user_login );
					}
				} elseif ( 'admin' === sanitize_key( (string) ( $row['actor_role'] ?? '' ) ) ) {
					$actor_name = 'ادمین پلتفرم';
				} elseif ( 'owner' === sanitize_key( (string) ( $row['actor_role'] ?? '' ) ) ) {
					$actor_name = 'مالک برند';
				}

				$raw_target_type = sanitize_key( (string) ( $row['target_type'] ?? 'tenant' ) );
				$target_type     = in_array( $raw_target_type, array( 'tenant', 'branch', 'membership', 'user' ), true ) ? $raw_target_type : 'tenant';

				$logs[] = array(
					'id'          => 'aud-wp-' . absint( $row['id'] ?? 0 ),
					'actorUserId' => $actor_uid,
					'actorName'   => $actor_name,
					'action'      => sanitize_key( (string) ( $row['action'] ?? '' ) ),
					'targetType'  => $target_type,
					'targetId'    => sanitize_text_field( (string) ( $row['target_id'] ?? $canon ) ),
					'summary'     => sanitize_text_field( (string) ( $row['summary'] ?? '' ) ),
					'createdAt'   => sanitize_text_field( (string) ( $row['created_at'] ?? gmdate( 'c' ) ) ),
				);
			}
		}

		return rest_ensure_response(
			array(
				'ok'   => true,
				'logs' => $logs,
			)
		);
	}
}
