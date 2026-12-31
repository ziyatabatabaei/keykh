<?php
/**
 * WordPress REST API Controller (/wp-json/kk/v1/*) for KeyKhalie Headless Frontend.
 * Every route defines an explicit permission_callback, tenant ownership verification, and strict validation.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_REST_API {

	const NAMESPACE = 'kk/v1';

	public static function init(): void {
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
	}

	public static function register_routes(): void {
		register_rest_route(
			self::NAMESPACE,
			'/health',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'handle_health' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/bootstrap',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => array( __CLASS__, 'handle_bootstrap' ),
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/articles',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => function () {
					return rest_ensure_response( KK_WP_Sync::get_wp_articles() );
				},
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/article-comments',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => function ( WP_REST_Request $request ) {
						$all      = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, array() );
						$comments = is_array( $all ) ? $all : array();
						if ( KK_Security::can_manage_platform( $request ) ) {
							return rest_ensure_response( array_values( $comments ) );
						}
						$public = array_values(
							array_filter(
								$comments,
								static function ( $item ): bool {
									return is_array( $item ) && ( $item['status'] ?? 'approved' ) === 'approved';
								}
							)
						);
						return rest_ensure_response( $public );
					},
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_article_comment' ),
					'permission_callback' => '__return_true',
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/article-comments/(?P<id>[a-zA-Z0-9-]+)',
			array(
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_moderate_article_comment' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( __CLASS__, 'handle_delete_article_comment' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/pages',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => function () {
					return rest_ensure_response( KK_WP_Sync::get_wp_custom_pages() );
				},
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/menus',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => function () {
					return rest_ensure_response( KK_WP_Sync::get_nav_menu() );
				},
				'permission_callback' => '__return_true',
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/site-config',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => function () {
						return rest_ensure_response( KK_WP_Sync::get_merged_site_config() );
					},
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_site_config' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
			)
		);

		// Catalog & Plan Administration Endpoints
		register_rest_route(
			self::NAMESPACE,
			'/plans',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => function () {
						return rest_ensure_response( KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_PLANS, KK_WP_Sync::default_plans() ) );
					},
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_plans' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/categories',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => function () {
						return rest_ensure_response( KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_CATEGORIES, KK_WP_Sync::default_categories() ) );
					},
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_categories' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/feature-catalog',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => function () {
						return rest_ensure_response( KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, KK_WP_Sync::default_feature_catalog() ) );
					},
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_feature_catalog' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
			)
		);

		// Tenant Endpoints
		register_rest_route(
			self::NAMESPACE,
			'/tenants',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_create_tenant' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<slug>[a-zA-Z0-9-]+)',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_get_tenant_by_slug' ),
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_tenant' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<id>[a-zA-Z0-9-]+)/overrides',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_update_tenant_overrides' ),
				'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<slug>[a-zA-Z0-9-]+)/crm',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_get_tenant_crm' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_save_tenant_crm' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tenants/(?P<slug>[a-zA-Z0-9-]+)/growth',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_get_tenant_growth' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_save_tenant_growth' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		// Services CRUD
		register_rest_route(
			self::NAMESPACE,
			'/services',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_services' ),
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_service' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/services/(?P<id>[a-zA-Z0-9-]+)',
			array(
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_service' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( __CLASS__, 'handle_delete_service' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		// Booking Resources CRUD (staff, systems, tables, rooms, bays)
		register_rest_route(
			self::NAMESPACE,
			'/resources',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_resources' ),
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_resource' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/resources/(?P<id>[a-zA-Z0-9-]+)',
			array(
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_resource' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( __CLASS__, 'handle_delete_resource' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		// Gallery & WordPress Media Library Upload
		register_rest_route(
			self::NAMESPACE,
			'/gallery',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_create_gallery_item' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/gallery/(?P<id>[a-zA-Z0-9-]+)',
			array(
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => array( __CLASS__, 'handle_update_gallery_item' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => array( __CLASS__, 'handle_delete_gallery_item' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/media/upload',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_media_upload' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		// Appointments (GET private scoped, POST transactional booking, PATCH status/reschedule)
		register_rest_route(
			self::NAMESPACE,
			'/appointments',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_appointments' ),
					'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_appointment' ),
					'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/appointments/(?P<id>[a-zA-Z0-9-]+)',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_patch_appointment' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		// Reviews & Waitlist
		register_rest_route(
			self::NAMESPACE,
			'/reviews',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_create_review' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/waitlist',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_create_waitlist' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		// Support Tickets
		register_rest_route(
			self::NAMESPACE,
			'/tickets',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_tickets' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_ticket' ),
					'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
				),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tickets/(?P<id>[a-zA-Z0-9-]+)/reply',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_reply_ticket' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/tickets/(?P<id>[a-zA-Z0-9-]+)',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_patch_ticket' ),
				'permission_callback' => array( 'KK_Security', 'can_access_manager_or_admin' ),
			)
		);

		// Public Contact Form & Admin Inbox
		register_rest_route(
			self::NAMESPACE,
			'/contact-messages',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'handle_list_contact_messages' ),
					'permission_callback' => array( 'KK_Security', 'can_manage_platform' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'handle_create_contact_message' ),
					'permission_callback' => '__return_true',
				),
			)
		);

		// Authenticated Current User Profile & Favorites Update
		register_rest_route(
			self::NAMESPACE,
			'/users/me',
			array(
				'methods'             => WP_REST_Server::EDITABLE,
				'callback'            => array( __CLASS__, 'handle_update_current_user' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		// Booking Direct Messaging & In-App Alert Read State (Phase 11 parity)
		register_rest_route(
			self::NAMESPACE,
			'/appointments/(?P<id>[a-zA-Z0-9-]+)/messages',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_send_appointment_message' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);

		register_rest_route(
			self::NAMESPACE,
			'/notifications/read',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( __CLASS__, 'handle_mark_notifications_read' ),
				'permission_callback' => array( 'KK_Security', 'can_access_authenticated' ),
			)
		);
	}

	public static function handle_health(): WP_REST_Response {
		return rest_ensure_response(
			array(
				'ok'        => true,
				'plugin'    => 'keykhalie-core',
				'version'   => KK_CORE_VERSION,
				'dbVersion' => get_option( KK_Migrations::OPT_DB_VERSION, '0.0.0' ),
				'wp'        => get_bloginfo( 'version' ),
			)
		);
	}

	public static function handle_bootstrap(): WP_REST_Response {
		return rest_ensure_response( KK_WP_Sync::build_public_bootstrap() );
	}

	public static function handle_update_site_config( WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_payload', 'بدنه درخواست معتبر نیست.', array( 'status' => 400 ) );
		}

		$current = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_SITE_CONFIG, KK_WP_Sync::default_site_config() );
		$clean   = self::sanitize_recursive_text( $body );
		// Safely merge list/visual keys ('mobileNav', 'mobileNavByRole', 'homeLayout', 'themePalette', 'panelMenus', 'roadmap', 'featureTabs', 'bookingBoard', 'heroScenarios', 'mediaSlots').
		$updated = KK_WP_Sync::apply_site_config_merge( is_array( $current ) ? $current : array(), $clean );
		KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_SITE_CONFIG, $updated );

		if ( isset( $body['navMenu'] ) && is_array( $body['navMenu'] ) ) {
			KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_NAV_MENU, self::sanitize_recursive_text( $body['navMenu'] ) );
		}

		KK_Security::write_audit_log( KK_Security::get_actor_context( $request ), 'update_site_config', 'site_config', 'global', 'Site configuration updated' );

		return rest_ensure_response(
			array(
				'ok'         => true,
				'siteConfig' => KK_WP_Sync::get_merged_site_config(),
			)
		);
	}

	public static function handle_update_plans( WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'فرمت پلن‌ها نامعتبر است.', array( 'status' => 400 ) );
		}
		KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_PLANS, self::sanitize_recursive_text( $body ) );
		return rest_ensure_response( array( 'ok' => true, 'plans' => KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_PLANS, KK_WP_Sync::default_plans() ) ) );
	}

	public static function handle_update_categories( WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'فرمت دسته‌بندی‌ها نامعتبر است.', array( 'status' => 400 ) );
		}
		KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_CATEGORIES, self::sanitize_recursive_text( $body ) );
		return rest_ensure_response( array( 'ok' => true, 'categories' => KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_CATEGORIES, KK_WP_Sync::default_categories() ) ) );
	}

	public static function handle_update_feature_catalog( WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'فرمت کاتالوگ امکانات نامعتبر است.', array( 'status' => 400 ) );
		}
		KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, self::sanitize_recursive_text( $body ) );
		return rest_ensure_response( array( 'ok' => true, 'featureCatalog' => KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, KK_WP_Sync::default_feature_catalog() ) ) );
	}

	public static function handle_create_tenant( WP_REST_Request $request ) {
		$actor = KK_Security::get_actor_context( $request );
		$body  = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'اطلاعات کسب‌وکار نامعتبر است.', array( 'status' => 400 ) );
		}

		$slug = sanitize_title( (string) ( $body['slug'] ?? '' ) );
		$name = sanitize_text_field( (string) ( $body['name'] ?? '' ) );
		if ( ! preg_match( '/^[a-z0-9][a-z0-9-]{2,31}$/', $slug ) || mb_strlen( $name ) < 2 ) {
			return new WP_Error( 'kk_validation', 'نام کسب‌وکار و نامک انگلیسی معتبر الزامی است.', array( 'status' => 422 ) );
		}

		$dup = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => 'publish',
				'posts_per_page' => 1,
				'meta_key'       => '_kk_slug',
				'meta_value'     => $slug,
			)
		);
		if ( ! empty( $dup ) ) {
			return new WP_Error( 'kk_slug_taken', 'این ساب‌دامین قبلاً ثبت شده است.', array( 'status' => 409 ) );
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'kk_tenant',
				'post_status'  => 'publish',
				'post_title'   => $name,
				'post_content' => sanitize_textarea_field( (string) ( $body['description'] ?? '' ) ),
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return $post_id;
		}

		$tenant_id = 'wp-tenant-' . $post_id;
		update_post_meta( $post_id, '_kk_slug', $slug );
		update_post_meta( $post_id, '_kk_tagline', sanitize_text_field( (string) ( $body['tagline'] ?? '' ) ) );
		update_post_meta( $post_id, '_kk_category_id', sanitize_text_field( (string) ( $body['categoryId'] ?? 'cat-barber' ) ) );
		update_post_meta( $post_id, '_kk_plan_id', 'free' );
		update_post_meta( $post_id, '_kk_owner_user_id', $actor['user_id'] );
		update_post_meta( $post_id, '_kk_province', sanitize_text_field( (string) ( $body['province'] ?? 'تهران' ) ) );
		update_post_meta( $post_id, '_kk_city', sanitize_text_field( (string) ( $body['city'] ?? 'تهران' ) ) );
		update_post_meta( $post_id, '_kk_neighborhood', sanitize_text_field( (string) ( $body['neighborhood'] ?? '' ) ) );
		update_post_meta( $post_id, '_kk_address', sanitize_text_field( (string) ( $body['address'] ?? '' ) ) );
		update_post_meta( $post_id, '_kk_phone', sanitize_text_field( (string) ( $body['phone'] ?? '' ) ) );
		update_post_meta( $post_id, '_kk_working_days', wp_json_encode( KK_WP_Sync::default_working_days(), JSON_UNESCAPED_UNICODE ) );
		update_post_meta( $post_id, '_kk_is_active', '1' );

		global $wpdb;
		$wpdb->insert(
			$wpdb->prefix . 'kk_tenant_memberships',
			array(
				'tenant_id'  => $tenant_id,
				'user_id'    => $actor['user_id'],
				'role'       => 'owner',
				'created_at' => current_time( 'mysql', true ),
			),
			array( '%s', '%s', '%s', '%s' )
		);

		return new WP_REST_Response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $post_id ) ),
			),
			201
		);
	}

	public static function handle_get_tenant_by_slug( WP_REST_Request $request ) {
		global $wpdb;
		$slug = sanitize_title( (string) $request->get_param( 'slug' ) );
		if ( '' === $slug ) {
			return new WP_Error( 'kk_missing_slug', 'نامک کسب‌وکار مشخص نیست.', array( 'status' => 400 ) );
		}

		$posts = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => 'publish',
				'posts_per_page' => 1,
				'meta_key'       => '_kk_slug',
				'meta_value'     => $slug,
			)
		);
		if ( empty( $posts ) ) {
			return new WP_Error( 'kk_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}

		$tenant_post = $posts[0];
		$tenant      = KK_WP_Sync::serialize_tenant( $tenant_post );
		$resources   = KK_Booking_Engine::get_tenant_resources( $tenant['id'] );

		// Return only sanitized booked time ranges (never customer PII) so slot locking stays private.
		$tbl_bookings = $wpdb->prefix . 'kk_bookings';
		$rows         = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT booking_date, start_time, end_time, resource_id, status FROM {$tbl_bookings} WHERE tenant_id = %s AND status IN ('confirmed','pending') LIMIT 400",
				$tenant['id']
			),
			ARRAY_A
		);

		$booked_slots = array();
		if ( is_array( $rows ) ) {
			foreach ( $rows as $row ) {
				$booked_slots[] = array(
					'date'       => sanitize_text_field( (string) $row['booking_date'] ),
					'startTime'  => sanitize_text_field( (string) $row['start_time'] ),
					'endTime'    => sanitize_text_field( (string) $row['end_time'] ),
					'resourceId' => sanitize_text_field( (string) ( $row['resource_id'] ?? '' ) ),
					'status'     => sanitize_key( (string) $row['status'] ),
				);
			}
		}

		return rest_ensure_response(
			array(
				'tenant'      => $tenant,
				'resources'   => $resources,
				'bookedSlots' => $booked_slots,
			)
		);
	}

	public static function handle_update_tenant( WP_REST_Request $request ) {
		$slug_or_id = sanitize_text_field( (string) $request->get_param( 'slug' ) );
		$tenant_id  = KK_Booking_Engine::resolve_tenant_post_id( $slug_or_id );

		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}

		$actor = KK_Security::get_actor_context( $request );
		if ( ! KK_Security::actor_owns_tenant( $actor, $tenant_id ) ) {
			return new WP_Error( 'kk_forbidden', 'شما مجوز ویرایش این کسب‌وکار را ندارید.', array( 'status' => 403 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'داده‌های ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}

		if ( isset( $body['name'] ) || isset( $body['description'] ) ) {
			wp_update_post(
				array(
					'ID'           => $tenant_id,
					'post_title'   => isset( $body['name'] ) ? sanitize_text_field( (string) $body['name'] ) : get_the_title( $tenant_id ),
					'post_content' => isset( $body['description'] ) ? sanitize_textarea_field( (string) $body['description'] ) : get_post_field( 'post_content', $tenant_id ),
				)
			);
		}
		$text_meta_map = array(
			'tagline'      => '_kk_tagline',
			'province'     => '_kk_province',
			'city'         => '_kk_city',
			'neighborhood' => '_kk_neighborhood',
			'address'      => '_kk_address',
			'phone'        => '_kk_phone',
			'instagram'    => '_kk_instagram',
			'logoText'     => '_kk_logo_text',
		);
		foreach ( $text_meta_map as $json_key => $meta_key ) {
			if ( isset( $body[ $json_key ] ) ) {
				update_post_meta( $tenant_id, $meta_key, sanitize_text_field( (string) $body[ $json_key ] ) );
			}
		}
		if ( isset( $body['themePresetOverride'] ) ) {
			update_post_meta( $tenant_id, '_kk_theme_preset_override', sanitize_key( (string) $body['themePresetOverride'] ) );
		}
		if ( isset( $body['accentColor'] ) || isset( $body['accentOverride'] ) ) {
			$raw_accent = isset( $body['accentOverride'] ) ? (string) $body['accentOverride'] : (string) $body['accentColor'];
			update_post_meta( $tenant_id, '_kk_accent_color', sanitize_hex_color( $raw_accent ) ?: '' );
		}
		if ( array_key_exists( 'heroBgColor', $body ) ) {
			$raw_hero_bg = is_string( $body['heroBgColor'] ) ? $body['heroBgColor'] : '';
			update_post_meta( $tenant_id, '_kk_hero_bg_color', sanitize_hex_color( $raw_hero_bg ) ?: '' );
		}
		if ( isset( $body['slotIntervalMinutes'] ) ) {
			update_post_meta( $tenant_id, '_kk_slot_interval', max( 10, absint( $body['slotIntervalMinutes'] ) ) );
		}
		if ( isset( $body['bufferMinutes'] ) ) {
			update_post_meta( $tenant_id, '_kk_buffer_minutes', max( 0, absint( $body['bufferMinutes'] ) ) );
		}
		if ( array_key_exists( 'allowInPersonPayment', $body ) ) { update_post_meta( $tenant_id, '_kk_allow_in_person_payment', ! empty( $body['allowInPersonPayment'] ) ? '1' : '0' ); }
		if ( isset( $body['bookingFlowOrder'] ) ) { update_post_meta( $tenant_id, '_kk_booking_flow_order', 'resource_first' === sanitize_key( (string) $body['bookingFlowOrder'] ) ? 'resource_first' : 'service_first' ); }
		if ( isset( $body['holidayDates'] ) && is_array( $body['holidayDates'] ) ) {
			$clean_holidays = array();
			foreach ( $body['holidayDates'] as $hd ) {
				$s = sanitize_text_field( (string) $hd );
				if ( preg_match( '/^\d{4}-\d{2}-\d{2}$/', $s ) ) {
					$clean_holidays[] = $s;
				}
			}
			update_post_meta( $tenant_id, '_kk_holiday_dates', wp_json_encode( array_values( array_unique( $clean_holidays ) ) ) );
		}
		if ( isset( $body['coverImage'] ) ) {
			$safe_cover = KK_Security::sanitize_safe_image_src( (string) $body['coverImage'], '' );
			if ( '' !== $safe_cover ) {
				update_post_meta( $tenant_id, '_kk_cover_image', $safe_cover );
			}
		}
		if ( isset( $body['logoImage'] ) ) {
			$safe_logo = KK_Security::sanitize_safe_image_src( (string) $body['logoImage'], '' );
			update_post_meta( $tenant_id, '_kk_logo_image', $safe_logo );
		}
		if ( isset( $body['visibleSections'] ) && is_array( $body['visibleSections'] ) ) {
			update_post_meta( $tenant_id, '_kk_visible_sections', wp_json_encode( self::sanitize_recursive_text( $body['visibleSections'] ) ) );
		}
		if ( isset( $body['profileSectionOrder'] ) && is_array( $body['profileSectionOrder'] ) ) {
			$clean_order = KK_WP_Sync::sanitize_profile_section_order( $body['profileSectionOrder'] );
			update_post_meta( $tenant_id, '_kk_profile_section_order', wp_json_encode( $clean_order ) );
		}
		if ( isset( $body['customChannels'] ) && is_array( $body['customChannels'] ) ) {
			$clean_channels = KK_WP_Sync::sanitize_custom_channels( $body['customChannels'] );
			update_post_meta( $tenant_id, '_kk_custom_channels', wp_json_encode( $clean_channels, JSON_UNESCAPED_UNICODE ) );
		}
		if ( isset( $body['workingDays'] ) && is_array( $body['workingDays'] ) ) {
			update_post_meta( $tenant_id, '_kk_working_days', wp_json_encode( self::sanitize_recursive_text( $body['workingDays'] ), JSON_UNESCAPED_UNICODE ) );
		}
		if ( isset( $body['staffMembers'] ) && is_array( $body['staffMembers'] ) ) {
			update_post_meta( $tenant_id, '_kk_staff_members', wp_json_encode( self::sanitize_recursive_text( $body['staffMembers'] ), JSON_UNESCAPED_UNICODE ) );
		}
		if ( isset( $body['dateOverrides'] ) && is_array( $body['dateOverrides'] ) ) {
			update_post_meta( $tenant_id, '_kk_date_overrides', wp_json_encode( self::sanitize_recursive_text( $body['dateOverrides'] ), JSON_UNESCAPED_UNICODE ) );
		}
		if ( isset( $body['bookingWindowDays'] ) ) {
			update_post_meta( $tenant_id, '_kk_booking_window_days', max( 7, min( 90, absint( $body['bookingWindowDays'] ) ) ) );
		}
		if ( isset( $body['seatingConfig'] ) && is_array( $body['seatingConfig'] ) ) {
			update_post_meta( $tenant_id, '_kk_seating_config', wp_json_encode( self::sanitize_recursive_text( $body['seatingConfig'] ), JSON_UNESCAPED_UNICODE ) );
		}
		if ( array_key_exists( 'customDomain', $body ) ) {
			$dom        = strtolower( trim( sanitize_text_field( (string) ( $body['customDomain'] ?? '' ) ) ) );
			$valid_dom  = '' !== $dom && preg_match( '/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $dom ) && 'keykhalie.ir' !== $dom && ! str_ends_with( $dom, '.keykhalie.ir' );
			$prev_dom   = strtolower( trim( (string) get_post_meta( $tenant_id, '_kk_custom_domain', true ) ) );
			$prev_st    = sanitize_key( (string) get_post_meta( $tenant_id, '_kk_custom_domain_status', true ) );
			update_post_meta( $tenant_id, '_kk_custom_domain', $valid_dom ? $dom : '' );
			if ( ! $valid_dom ) {
				update_post_meta( $tenant_id, '_kk_custom_domain_status', 'unconfigured' );
			} else {
				$req_st = sanitize_key( (string) ( $body['customDomainStatus'] ?? 'pending_dns' ) );
				if ( 'admin' === ( $actor['role'] ?? '' ) && in_array( $req_st, array( 'pending_dns', 'active', 'unconfigured' ), true ) ) {
					update_post_meta( $tenant_id, '_kk_custom_domain_status', $req_st );
				} elseif ( $dom === $prev_dom && 'active' === $prev_st ) {
					update_post_meta( $tenant_id, '_kk_custom_domain_status', 'active' );
				} else {
					update_post_meta( $tenant_id, '_kk_custom_domain_status', 'pending_dns' );
				}
			}
		}

		KK_Security::write_audit_log( $actor, 'update_tenant', 'tenant', 'wp-tenant-' . $tenant_id, 'Tenant profile or schedule updated' );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_id ) ),
			)
		);
	}

	/**
	 * Private CRM endpoint: list manager-only customer profiles/notes for a tenant.
	 * Never included in public serialize_tenant() or bootstrap payloads.
	 */
	public static function handle_get_tenant_crm( WP_REST_Request $request ) {
		$slug_or_id = sanitize_text_field( (string) $request->get_param( 'slug' ) );
		$tenant_id  = KK_Booking_Engine::resolve_tenant_post_id( $slug_or_id );
		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$actor = KK_Security::get_actor_context( $request );
		if ( ! KK_Security::actor_owns_tenant( $actor, $tenant_id ) ) {
			return new WP_Error( 'kk_forbidden', 'شما مجوز مشاهده پرونده مشتریان این کسب‌وکار را ندارید.', array( 'status' => 403 ) );
		}
		$raw     = json_decode( (string) get_post_meta( $tenant_id, '_kk_customer_crm', true ), true );
		$records = is_array( $raw ) ? array_values( $raw ) : array();
		return rest_ensure_response(
			array(
				'ok'      => true,
				'records' => $records,
			)
		);
	}

	/**
	 * Private CRM endpoint: create or update a customer note/tag record for a tenant.
	 */
	public static function handle_save_tenant_crm( WP_REST_Request $request ) {
		$slug_or_id = sanitize_text_field( (string) $request->get_param( 'slug' ) );
		$tenant_id  = KK_Booking_Engine::resolve_tenant_post_id( $slug_or_id );
		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$actor = KK_Security::get_actor_context( $request );
		if ( ! KK_Security::actor_owns_tenant( $actor, $tenant_id ) ) {
			return new WP_Error( 'kk_forbidden', 'شما مجوز ویرایش پرونده مشتریان این کسب‌وکار را ندارید.', array( 'status' => 403 ) );
		}
		$body  = $request->get_json_params();
		$phone = is_array( $body ) && isset( $body['phone'] ) ? preg_replace( '/[^0-9]/', '', (string) $body['phone'] ) : '';
		if ( strlen( $phone ) < 8 || strlen( $phone ) > 15 ) {
			return new WP_Error( 'kk_invalid_phone', 'شماره موبایل مشتری نامعتبر است.', array( 'status' => 400 ) );
		}
		$allowed_tags = array( 'vip', 'regular', 'new', 'risk', 'sensitive' );
		$clean_tags   = array();
		if ( isset( $body['tags'] ) && is_array( $body['tags'] ) ) {
			foreach ( array_slice( $body['tags'], 0, 8 ) as $t ) {
				$kt = sanitize_key( (string) $t );
				if ( in_array( $kt, $allowed_tags, true ) && ! in_array( $kt, $clean_tags, true ) ) {
					$clean_tags[] = $kt;
				}
			}
		}
		$canonical_tid = 'wp-tenant-' . $tenant_id;
		$record        = array(
			'tenantId'  => $canonical_tid,
			'phone'     => $phone,
			'tags'      => $clean_tags,
			'notes'     => isset( $body['notes'] ) ? mb_substr( sanitize_textarea_field( (string) $body['notes'] ), 0, 800 ) : '',
			'birthDate' => isset( $body['birthDate'] ) ? mb_substr( sanitize_text_field( (string) $body['birthDate'] ), 0, 30 ) : '',
			'updatedAt' => gmdate( 'c' ),
		);
		if ( isset( $body['name'] ) && '' !== trim( (string) $body['name'] ) ) {
			$record['name'] = mb_substr( sanitize_text_field( (string) $body['name'] ), 0, 80 );
		}
		if ( isset( $body['ledgerEntries'] ) && is_array( $body['ledgerEntries'] ) ) {
			$ledger_res              = KK_WP_Sync::sanitize_crm_ledger( $body['ledgerEntries'] );
			$record['ledgerEntries'] = $ledger_res['entries'];
			$record['ledgerBalance'] = $ledger_res['balance'];
		}

		$raw = json_decode( (string) get_post_meta( $tenant_id, '_kk_customer_crm', true ), true );
		$map = is_array( $raw ) ? $raw : array();
		if ( count( $map ) >= 500 && ! isset( $map[ $phone ] ) ) {
			return new WP_Error( 'kk_crm_limit', 'حداکثر ۵۰۰ پرونده CRM برای هر کسب‌وکار مجاز است.', array( 'status' => 429 ) );
		}
		$map[ $phone ] = $record;
		update_post_meta( $tenant_id, '_kk_customer_crm', wp_json_encode( $map, JSON_UNESCAPED_UNICODE ) );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'record' => $record,
			)
		);
	}

	/**
	 * Private growth suite endpoint (finance, SMS automation, loyalty, discount codes, packages, gift cards, NFC/branch).
	 * Strictly restricted to the owning manager or platform admin; never exposed in public bootstrap/tenant payloads.
	 */
	public static function handle_get_tenant_growth( WP_REST_Request $request ) {
		$slug_or_id = sanitize_text_field( (string) $request->get_param( 'slug' ) );
		$tenant_id  = KK_Booking_Engine::resolve_tenant_post_id( $slug_or_id );
		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$actor = KK_Security::get_actor_context( $request );
		if ( ! KK_Security::actor_owns_tenant( $actor, $tenant_id ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$raw = json_decode( (string) get_post_meta( $tenant_id, '_kk_tenant_growth', true ), true );
		$out = is_array( $raw ) ? $raw : array();
		return rest_ensure_response(
			array(
				'ok'              => true,
				'growth'          => isset( $out['growth'] ) && is_array( $out['growth'] ) ? $out['growth'] : null,
				'discountCodes'   => isset( $out['discountCodes'] ) && is_array( $out['discountCodes'] ) ? array_values( $out['discountCodes'] ) : array(),
				'servicePackages' => isset( $out['servicePackages'] ) && is_array( $out['servicePackages'] ) ? array_values( $out['servicePackages'] ) : array(),
				'giftCards'       => isset( $out['giftCards'] ) && is_array( $out['giftCards'] ) ? array_values( $out['giftCards'] ) : array(),
			)
		);
	}

	public static function handle_save_tenant_growth( WP_REST_Request $request ) {
		$slug_or_id = sanitize_text_field( (string) $request->get_param( 'slug' ) );
		$tenant_id  = KK_Booking_Engine::resolve_tenant_post_id( $slug_or_id );
		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$actor = KK_Security::get_actor_context( $request );
		if ( ! KK_Security::actor_owns_tenant( $actor, $tenant_id ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'داده ارسالی نامعتبر است.', array( 'status' => 400 ) );
		}
		$existing = json_decode( (string) get_post_meta( $tenant_id, '_kk_tenant_growth', true ), true );
		$store    = is_array( $existing ) ? $existing : array();
		if ( isset( $body['growth'] ) && is_array( $body['growth'] ) ) {
			$store['growth'] = self::sanitize_recursive_text( $body['growth'] );
		}
		foreach ( array( 'discountCodes', 'servicePackages', 'giftCards' ) as $list_key ) {
			if ( isset( $body[ $list_key ] ) && is_array( $body[ $list_key ] ) ) {
				$store[ $list_key ] = self::sanitize_recursive_text( array_slice( array_values( $body[ $list_key ] ), 0, 200 ) );
			}
		}
		update_post_meta( $tenant_id, '_kk_tenant_growth', wp_json_encode( $store, JSON_UNESCAPED_UNICODE ) );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_update_tenant_overrides( WP_REST_Request $request ) {
		$raw_id    = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$tenant_id = KK_Booking_Engine::resolve_tenant_post_id( $raw_id );
		if ( $tenant_id <= 0 || 'kk_tenant' !== get_post_type( $tenant_id ) ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'بدنه درخواست نامعتبر است.', array( 'status' => 400 ) );
		}

		if ( isset( $body['planId'] ) ) {
			update_post_meta( $tenant_id, '_kk_plan_id', sanitize_key( (string) $body['planId'] ) );
		}
		if ( isset( $body['isActive'] ) ) {
			update_post_meta( $tenant_id, '_kk_is_active', $body['isActive'] ? '1' : '0' );
		}
		if ( isset( $body['featureOverrides'] ) && is_array( $body['featureOverrides'] ) ) {
			$clean_features = array();
			foreach ( $body['featureOverrides'] as $k => $v ) {
				$clean_features[ sanitize_key( (string) $k ) ] = (bool) $v;
			}
			update_post_meta( $tenant_id, '_kk_feature_overrides', wp_json_encode( $clean_features ) );
		}
		if ( isset( $body['limitOverrides'] ) && is_array( $body['limitOverrides'] ) ) {
			$clean_limits = array();
			foreach ( $body['limitOverrides'] as $k => $v ) {
				if ( is_numeric( $v ) ) {
					$clean_limits[ sanitize_text_field( (string) $k ) ] = (int) $v;
				}
			}
			update_post_meta( $tenant_id, '_kk_limit_overrides', wp_json_encode( $clean_limits ) );
		}

		KK_Security::write_audit_log( KK_Security::get_actor_context( $request ), 'update_tenant_overrides', 'tenant', 'wp-tenant-' . $tenant_id, 'Plan or feature overrides updated' );

		return rest_ensure_response(
			array(
				'ok'     => true,
				'tenant' => KK_WP_Sync::serialize_tenant( get_post( $tenant_id ) ),
			)
		);
	}

	public static function handle_list_services( WP_REST_Request $request ): WP_REST_Response {
		$tenant_id = sanitize_text_field( (string) $request->get_param( 'tenantId' ) );
		$args      = array(
			'post_type'      => 'kk_service',
			'post_status'    => 'publish',
			'posts_per_page' => 200,
		);
		if ( '' !== $tenant_id ) {
			$args['meta_key']   = '_kk_tenant_id';
			$args['meta_value'] = $tenant_id;
		}
		$posts = get_posts( $args );
		$out   = array();
		foreach ( $posts as $sp ) {
			$svc_out = array(
				'id'              => 'wp-service-' . $sp->ID,
				'tenantId'        => sanitize_text_field( (string) get_post_meta( $sp->ID, '_kk_tenant_id', true ) ),
				'name'            => sanitize_text_field( $sp->post_title ),
				'description'     => sanitize_textarea_field( wp_strip_all_tags( $sp->post_content ) ),
				'durationMinutes' => max( 5, absint( get_post_meta( $sp->ID, '_kk_duration_minutes', true ) ?: 30 ) ),
				'price'           => absint( get_post_meta( $sp->ID, '_kk_price', true ) ),
				'isActive'        => '0' !== (string) get_post_meta( $sp->ID, '_kk_is_active', true ),
			);
			$dep_pct = min( 100, absint( get_post_meta( $sp->ID, '_kk_deposit_percent', true ) ) );
			$free_hr = min( 168, absint( get_post_meta( $sp->ID, '_kk_free_cancel_hours', true ) ) );
			$pen_pct = min( 100, absint( get_post_meta( $sp->ID, '_kk_no_show_penalty_percent', true ) ) );
			if ( $dep_pct > 0 ) { $svc_out['depositPercent'] = $dep_pct; }
			if ( $free_hr > 0 ) { $svc_out['freeCancelHours'] = $free_hr; }
			if ( $pen_pct > 0 ) { $svc_out['noShowPenaltyPercent'] = $pen_pct; }
			$svc_ip = KK_WP_Sync::sanitize_payment_mode( get_post_meta( $sp->ID, '_kk_allow_in_person_payment', true ) );
			if ( 'inherit' !== $svc_ip ) { $svc_out['allowInPersonPayment'] = $svc_ip; }
			$intake_raw = json_decode( (string) get_post_meta( $sp->ID, '_kk_intake_fields', true ), true );
			if ( is_array( $intake_raw ) && ! empty( $intake_raw ) ) { $svc_out['intakeFields'] = KK_WP_Sync::sanitize_intake_fields( $intake_raw ); }
			$out[] = $svc_out;
		}
		return rest_ensure_response( $out );
	}

	public static function handle_create_service( WP_REST_Request $request ) {
		$actor     = KK_Security::get_actor_context( $request );
		$body      = $request->get_json_params();
		$tenant_id = sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) );
		$post_tid  = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );

		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'مجوز افزودن خدمت برای این کسب‌وکار را ندارید.', array( 'status' => 403 ) );
		}

		$name = sanitize_text_field( (string) ( $body['name'] ?? '' ) );
		if ( mb_strlen( $name ) < 2 ) {
			return new WP_Error( 'kk_validation', 'نام خدمت معتبر نیست.', array( 'status' => 422 ) );
		}

		$svc_id = wp_insert_post(
			array(
				'post_type'    => 'kk_service',
				'post_status'  => 'publish',
				'post_title'   => $name,
				'post_content' => sanitize_textarea_field( (string) ( $body['description'] ?? '' ) ),
			),
			true
		);
		if ( is_wp_error( $svc_id ) ) {
			return $svc_id;
		}

		$canonical_tid = 'wp-tenant-' . $post_tid;
		$duration      = max( 5, min( 720, absint( $body['durationMinutes'] ?? 30 ) ) );
		$duration_note = sanitize_text_field( (string) ( $body['durationNote'] ?? '' ) );
		$price         = absint( $body['price'] ?? 0 );
		$dep_pct       = min( 100, absint( $body['depositPercent'] ?? 0 ) );
		$free_hr       = min( 168, absint( $body['freeCancelHours'] ?? 0 ) );
		$pen_pct       = min( 100, absint( $body['noShowPenaltyPercent'] ?? 0 ) );
		update_post_meta( $svc_id, '_kk_tenant_id', $canonical_tid );
		update_post_meta( $svc_id, '_kk_duration_minutes', $duration );
		update_post_meta( $svc_id, '_kk_duration_note', $duration_note );
		update_post_meta( $svc_id, '_kk_price', $price );
		update_post_meta( $svc_id, '_kk_deposit_percent', $dep_pct );
		update_post_meta( $svc_id, '_kk_free_cancel_hours', $free_hr );
		update_post_meta( $svc_id, '_kk_no_show_penalty_percent', $pen_pct );
		$svc_ip = KK_WP_Sync::sanitize_payment_mode( $body['allowInPersonPayment'] ?? 'inherit' );
		update_post_meta( $svc_id, '_kk_allow_in_person_payment', $svc_ip );
		update_post_meta( $svc_id, '_kk_is_active', ! isset( $body['isActive'] ) || $body['isActive'] ? '1' : '0' );
		$clean_intake = isset( $body['intakeFields'] ) && is_array( $body['intakeFields'] ) ? KK_WP_Sync::sanitize_intake_fields( $body['intakeFields'] ) : array();
		if ( ! empty( $clean_intake ) ) { update_post_meta( $svc_id, '_kk_intake_fields', wp_json_encode( $clean_intake, JSON_UNESCAPED_UNICODE ) ); }

		$created_svc = array(
			'id'              => 'wp-service-' . $svc_id,
			'tenantId'        => $canonical_tid,
			'name'            => $name,
			'description'     => sanitize_textarea_field( (string) ( $body['description'] ?? '' ) ),
			'durationMinutes' => $duration,
			'durationNote'    => '' !== $duration_note ? $duration_note : null,
			'price'           => $price,
			'isActive'        => true,
		);
		if ( $dep_pct > 0 ) { $created_svc['depositPercent'] = $dep_pct; }
		if ( $free_hr > 0 ) { $created_svc['freeCancelHours'] = $free_hr; }
		if ( $pen_pct > 0 ) { $created_svc['noShowPenaltyPercent'] = $pen_pct; }
		if ( 'inherit' !== $svc_ip ) { $created_svc['allowInPersonPayment'] = $svc_ip; }
		if ( ! empty( $clean_intake ) ) { $created_svc['intakeFields'] = $clean_intake; }

		return new WP_REST_Response(
			array(
				'ok'      => true,
				'service' => $created_svc,
			),
			201
		);
	}

	public static function handle_update_service( WP_REST_Request $request ) {
		$actor  = KK_Security::get_actor_context( $request );
		$raw_id = str_replace( 'wp-service-', '', (string) $request->get_param( 'id' ) );
		$svc_id = absint( $raw_id );
		if ( $svc_id <= 0 || 'kk_service' !== get_post_type( $svc_id ) ) {
			return new WP_Error( 'kk_not_found', 'خدمت یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $svc_id, '_kk_tenant_id', true ) );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}

		$body = $request->get_json_params();
		if ( isset( $body['name'] ) || isset( $body['description'] ) ) {
			wp_update_post(
				array(
					'ID'           => $svc_id,
					'post_title'   => isset( $body['name'] ) ? sanitize_text_field( (string) $body['name'] ) : get_the_title( $svc_id ),
					'post_content' => isset( $body['description'] ) ? sanitize_textarea_field( (string) $body['description'] ) : get_post_field( 'post_content', $svc_id ),
				)
			);
		}
		if ( isset( $body['durationMinutes'] ) ) {
			update_post_meta( $svc_id, '_kk_duration_minutes', max( 5, min( 720, absint( $body['durationMinutes'] ) ) ) );
		}
		if ( array_key_exists( 'durationNote', $body ) ) {
			update_post_meta( $svc_id, '_kk_duration_note', sanitize_text_field( (string) ( $body['durationNote'] ?? '' ) ) );
		}
		if ( isset( $body['price'] ) ) {
			update_post_meta( $svc_id, '_kk_price', absint( $body['price'] ) );
		}
		if ( array_key_exists( 'depositPercent', $body ) ) {
			update_post_meta( $svc_id, '_kk_deposit_percent', min( 100, absint( $body['depositPercent'] ?? 0 ) ) );
		}
		if ( array_key_exists( 'freeCancelHours', $body ) ) {
			update_post_meta( $svc_id, '_kk_free_cancel_hours', min( 168, absint( $body['freeCancelHours'] ?? 0 ) ) );
		}
		if ( array_key_exists( 'noShowPenaltyPercent', $body ) ) {
			update_post_meta( $svc_id, '_kk_no_show_penalty_percent', min( 100, absint( $body['noShowPenaltyPercent'] ?? 0 ) ) );
		}
		if ( array_key_exists( 'allowInPersonPayment', $body ) ) { update_post_meta( $svc_id, '_kk_allow_in_person_payment', KK_WP_Sync::sanitize_payment_mode( $body['allowInPersonPayment'] ) ); }
		if ( isset( $body['isActive'] ) ) {
			update_post_meta( $svc_id, '_kk_is_active', $body['isActive'] ? '1' : '0' );
		}
		if ( array_key_exists( 'intakeFields', $body ) ) {
			$clean_intake = is_array( $body['intakeFields'] ) ? KK_WP_Sync::sanitize_intake_fields( $body['intakeFields'] ) : array();
			update_post_meta( $svc_id, '_kk_intake_fields', wp_json_encode( $clean_intake, JSON_UNESCAPED_UNICODE ) );
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_create_article_comment( WP_REST_Request $request ) {
		$body        = $request->get_json_params();
		$article_id  = sanitize_text_field( (string) ( $body['articleId'] ?? '' ) );
		$author_name = sanitize_text_field( (string) ( $body['authorName'] ?? '' ) );
		$content     = sanitize_textarea_field( (string) ( $body['content'] ?? '' ) );
		if ( '' === $article_id || mb_strlen( $author_name ) < 2 || mb_strlen( $content ) < 4 || mb_strlen( $content ) > 800 ) {
			return new WP_Error( 'kk_validation', 'لطفاً نام و متن دیدگاه (۴ تا ۸۰۰ کاراکتر) را کامل وارد کنید.', array( 'status' => 422 ) );
		}
		$comments = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, array() );
		if ( ! is_array( $comments ) ) {
			$comments = array();
		}
		$entry = array(
			'id'         => 'ac-' . wp_rand( 100000, 999999 ) . '-' . time(),
			'articleId'  => $article_id,
			'authorName' => $author_name,
			'content'    => $content,
			'createdAt'  => gmdate( 'c' ),
			'status'     => 'pending',
		);
		array_unshift( $comments, $entry );
		update_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, wp_json_encode( $comments, JSON_UNESCAPED_UNICODE ), false );
		return new WP_REST_Response( array( 'ok' => true, 'comment' => $entry ), 201 );
	}

	public static function handle_moderate_article_comment( WP_REST_Request $request ) {
		$id     = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$body   = $request->get_json_params();
		$status = in_array( (string) ( $body['status'] ?? 'approved' ), array( 'approved', 'pending' ), true ) ? (string) $body['status'] : 'approved';
		$comments = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, array() );
		if ( is_array( $comments ) ) {
			foreach ( $comments as &$cm ) {
				if ( isset( $cm['id'] ) && $cm['id'] === $id ) {
					$cm['status'] = $status;
				}
			}
			update_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, wp_json_encode( $comments, JSON_UNESCAPED_UNICODE ), false );
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_delete_article_comment( WP_REST_Request $request ) {
		$id       = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$comments = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, array() );
		if ( is_array( $comments ) ) {
			$comments = array_values( array_filter( $comments, function ( $cm ) use ( $id ) {
				return ( $cm['id'] ?? '' ) !== $id;
			} ) );
			update_option( KK_WP_Sync::OPT_ARTICLE_COMMENTS, wp_json_encode( $comments, JSON_UNESCAPED_UNICODE ), false );
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_delete_service( WP_REST_Request $request ) {
		$actor  = KK_Security::get_actor_context( $request );
		$raw_id = str_replace( 'wp-service-', '', (string) $request->get_param( 'id' ) );
		$svc_id = absint( $raw_id );
		if ( $svc_id <= 0 || 'kk_service' !== get_post_type( $svc_id ) ) {
			return new WP_Error( 'kk_not_found', 'خدمت یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $svc_id, '_kk_tenant_id', true ) );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		wp_delete_post( $svc_id, true );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_list_resources( WP_REST_Request $request ): WP_REST_Response {
		global $wpdb;
		$tenant_id = sanitize_text_field( (string) $request->get_param( 'tenantId' ) );
		$tbl       = $wpdb->prefix . 'kk_resources';

		if ( '' !== $tenant_id ) {
			$rows = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$tbl} WHERE tenant_id = %s ORDER BY id ASC", $tenant_id ), ARRAY_A );
		} else {
			$rows = $wpdb->get_results( "SELECT * FROM {$tbl} WHERE is_active = 1 ORDER BY id ASC", ARRAY_A );
		}

		$out = array();
		foreach ( (array) $rows as $r ) {
			$out[] = array(
				'id'        => 'res-' . $r['id'],
				'tenantId'  => $r['tenant_id'],
				'name'      => sanitize_text_field( $r['name'] ),
				'kind'      => sanitize_key( $r['kind'] ),
				'capacity'  => max( 1, (int) $r['capacity'] ),
				'specialty' => sanitize_text_field( (string) ( $r['specialty'] ?? '' ) ),
				'isActive'  => (bool) $r['is_active'],
			);
		}
		return rest_ensure_response( $out );
	}

	public static function handle_create_resource( WP_REST_Request $request ) {
		global $wpdb;
		$actor     = KK_Security::get_actor_context( $request );
		$body      = $request->get_json_params();
		$tenant_id = sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) );
		$post_tid  = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );

		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}

		$name     = sanitize_text_field( (string) ( $body['name'] ?? '' ) );
		$kind     = in_array( (string) ( $body['kind'] ?? 'staff' ), array( 'staff', 'system', 'table', 'bay', 'room' ), true ) ? (string) $body['kind'] : 'staff';
		$capacity = max( 1, min( 50, absint( $body['capacity'] ?? 1 ) ) );
		if ( mb_strlen( $name ) < 2 ) {
			return new WP_Error( 'kk_validation', 'نام منبع رزرو حداقل ۲ کاراکتر است.', array( 'status' => 422 ) );
		}

		$canonical_tid = 'wp-tenant-' . $post_tid;
		$specialty     = sanitize_text_field( (string) ( $body['specialty'] ?? '' ) );
		$wpdb->insert(
			$wpdb->prefix . 'kk_resources',
			array(
				'tenant_id'  => $canonical_tid,
				'name'       => $name,
				'kind'       => $kind,
				'capacity'   => $capacity,
				'specialty'  => $specialty,
				'is_active'  => 1,
				'created_at' => current_time( 'mysql', true ),
			),
			array( '%s', '%s', '%s', '%d', '%s', '%d', '%s' )
		);

		$new_id = (int) $wpdb->insert_id;
		$zone            = isset( $body['zone'] ) && in_array( (string) $body['zone'], array( 'indoor', 'outdoor' ), true ) ? (string) $body['zone'] : '';
		$seats           = isset( $body['seats'] ) ? max( 1, min( 20, absint( $body['seats'] ) ) ) : 0;
		$code            = isset( $body['tableCode'] ) ? sanitize_text_field( (string) $body['tableCode'] ) : '';
		$price           = isset( $body['price'] ) ? max( 0, absint( $body['price'] ) ) : null;
		$pricing_basis   = isset( $body['pricingBasis'] ) && in_array( (string) $body['pricingBasis'], array( 'per_table', 'per_person' ), true ) ? (string) $body['pricingBasis'] : '';
		$discount_pct    = isset( $body['discountPercent'] ) ? max( 0, min( 90, absint( $body['discountPercent'] ) ) ) : null;
		$duration_min    = isset( $body['durationMinutes'] ) ? max( 15, min( 720, absint( $body['durationMinutes'] ) ) ) : 0;
		$description     = isset( $body['description'] ) ? sanitize_text_field( (string) $body['description'] ) : '';
		$min_order       = isset( $body['minOrderAmount'] ) ? max( 0, absint( $body['minOrderAmount'] ) ) : 0;
		$device_type     = isset( $body['deviceType'] ) && in_array( (string) $body['deviceType'], array( 'pc', 'ps5', 'ps4', 'xbox_series', 'vr', 'other' ), true ) ? (string) $body['deviceType'] : '';
		$booking_mode    = isset( $body['bookingMode'] ) && in_array( (string) $body['bookingMode'], array( 'instant', 'approval' ), true ) ? (string) $body['bookingMode'] : '';
		$deposit_pct     = isset( $body['depositPercent'] ) ? min( 100, absint( $body['depositPercent'] ) ) : null;
		$free_cancel_hrs = isset( $body['freeCancelHours'] ) ? min( 168, absint( $body['freeCancelHours'] ) ) : null;
		$noshow_pen_pct  = isset( $body['noShowPenaltyPercent'] ) ? min( 100, absint( $body['noShowPenaltyPercent'] ) ) : null;
		$custom_kind_lbl = isset( $body['customKindLabel'] ) ? sanitize_text_field( (string) $body['customKindLabel'] ) : '';
		$amenities       = array();
		if ( isset( $body['amenities'] ) && is_array( $body['amenities'] ) ) {
			foreach ( array_slice( $body['amenities'], 0, 12 ) as $am ) {
				$clean_am = sanitize_text_field( (string) $am );
				if ( $clean_am !== '' ) {
					$amenities[] = $clean_am;
				}
			}
		}

		$service_ids     = array();
		if ( isset( $body['serviceIds'] ) && is_array( $body['serviceIds'] ) ) {
			foreach ( array_slice( $body['serviceIds'], 0, 40 ) as $sid ) {
				$clean_sid = sanitize_text_field( (string) $sid );
				if ( $clean_sid !== '' && ! in_array( $clean_sid, $service_ids, true ) ) {
					$service_ids[] = $clean_sid;
				}
			}
		}

		$res_ip  = isset( $body['allowInPersonPayment'] ) ? KK_WP_Sync::sanitize_payment_mode( $body['allowInPersonPayment'] ) : 'inherit';
		$res_ov  = isset( $body['serviceOverrides'] ) ? KK_WP_Sync::sanitize_service_overrides( $body['serviceOverrides'] ) : array();
		$has_meta = ( $zone || $seats > 0 || $code !== '' || $price !== null || $pricing_basis || $discount_pct !== null || $duration_min > 0 || $description !== '' || ! empty( $amenities ) || ! empty( $service_ids ) || $min_order > 0 || $device_type || $booking_mode || $deposit_pct !== null || $free_cancel_hrs !== null || $noshow_pen_pct !== null || $custom_kind_lbl !== '' || 'inherit' !== $res_ip || ! empty( $res_ov ) );
		if ( $has_meta ) {
			$meta_entry = array();
			if ( $zone ) { $meta_entry['zone'] = $zone; }
			if ( $seats > 0 ) { $meta_entry['seats'] = $seats; }
			if ( $code !== '' ) { $meta_entry['tableCode'] = $code; }
			if ( $price !== null ) { $meta_entry['price'] = $price; }
			if ( $pricing_basis ) { $meta_entry['pricingBasis'] = $pricing_basis; }
			if ( $discount_pct !== null ) { $meta_entry['discountPercent'] = $discount_pct; }
			if ( $duration_min > 0 ) { $meta_entry['durationMinutes'] = $duration_min; }
			if ( $description !== '' ) { $meta_entry['description'] = $description; }
			if ( ! empty( $amenities ) ) { $meta_entry['amenities'] = $amenities; }
			if ( ! empty( $service_ids ) ) { $meta_entry['serviceIds'] = $service_ids; }
			if ( $min_order > 0 ) { $meta_entry['minOrderAmount'] = $min_order; }
			if ( $device_type ) { $meta_entry['deviceType'] = $device_type; }
			if ( $booking_mode ) { $meta_entry['bookingMode'] = $booking_mode; }
			if ( $deposit_pct !== null && $deposit_pct > 0 ) { $meta_entry['depositPercent'] = $deposit_pct; }
			if ( $free_cancel_hrs !== null && $free_cancel_hrs > 0 ) { $meta_entry['freeCancelHours'] = $free_cancel_hrs; }
			if ( $noshow_pen_pct !== null && $noshow_pen_pct > 0 ) { $meta_entry['noShowPenaltyPercent'] = $noshow_pen_pct; }
			if ( $custom_kind_lbl !== '' ) { $meta_entry['customKindLabel'] = $custom_kind_lbl; }
			if ( 'inherit' !== $res_ip ) { $meta_entry['allowInPersonPayment'] = $res_ip; }
			if ( ! empty( $res_ov ) ) { $meta_entry['serviceOverrides'] = $res_ov; }

			$meta_map            = get_option( 'kk_resource_seating_meta', array() );
			$meta_map            = is_array( $meta_map ) ? $meta_map : array();
			$meta_map[ $new_id ] = $meta_entry;
			update_option( 'kk_resource_seating_meta', $meta_map, false );
		}

		$response_resource = array(
			'id'        => 'res-' . $new_id,
			'tenantId'  => $canonical_tid,
			'name'      => $name,
			'kind'      => $kind,
			'capacity'  => $capacity,
			'specialty' => $specialty,
			'isActive'  => true,
		);
		if ( $zone ) { $response_resource['zone'] = $zone; }
		if ( $seats > 0 ) { $response_resource['seats'] = $seats; }
		if ( $code !== '' ) { $response_resource['tableCode'] = $code; }
		if ( $price !== null ) { $response_resource['price'] = $price; }
		if ( $pricing_basis ) { $response_resource['pricingBasis'] = $pricing_basis; }
		if ( $discount_pct !== null ) { $response_resource['discountPercent'] = $discount_pct; }
		if ( $duration_min > 0 ) { $response_resource['durationMinutes'] = $duration_min; }
		if ( $description !== '' ) { $response_resource['description'] = $description; }
		if ( ! empty( $amenities ) ) { $response_resource['amenities'] = $amenities; }
		if ( ! empty( $service_ids ) ) { $response_resource['serviceIds'] = $service_ids; }
		if ( $min_order > 0 ) { $response_resource['minOrderAmount'] = $min_order; }
		if ( $device_type ) { $response_resource['deviceType'] = $device_type; }
		if ( $booking_mode ) { $response_resource['bookingMode'] = $booking_mode; }
		if ( $deposit_pct !== null && $deposit_pct > 0 ) { $response_resource['depositPercent'] = $deposit_pct; }
		if ( $free_cancel_hrs !== null && $free_cancel_hrs > 0 ) { $response_resource['freeCancelHours'] = $free_cancel_hrs; }
		if ( $noshow_pen_pct !== null && $noshow_pen_pct > 0 ) { $response_resource['noShowPenaltyPercent'] = $noshow_pen_pct; }
		if ( $custom_kind_lbl !== '' ) { $response_resource['customKindLabel'] = $custom_kind_lbl; }
		if ( 'inherit' !== $res_ip ) { $response_resource['allowInPersonPayment'] = $res_ip; }
		if ( ! empty( $res_ov ) ) { $response_resource['serviceOverrides'] = $res_ov; }

		return new WP_REST_Response(
			array(
				'ok'       => true,
				'resource' => $response_resource,
			),
			201
		);
	}

	public static function handle_update_resource( WP_REST_Request $request ) {
		global $wpdb;
		$actor  = KK_Security::get_actor_context( $request );
		$raw_id = absint( str_replace( 'res-', '', (string) $request->get_param( 'id' ) ) );
		$tbl    = $wpdb->prefix . 'kk_resources';
		$row    = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$tbl} WHERE id = %d", $raw_id ), ARRAY_A );
		if ( ! $row ) {
			return new WP_Error( 'kk_not_found', 'منبع یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) $row['tenant_id'] );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}

		$body   = $request->get_json_params();
		$update = array();
		if ( isset( $body['name'] ) ) {
			$update['name'] = sanitize_text_field( (string) $body['name'] );
		}
		if ( isset( $body['kind'] ) && in_array( (string) $body['kind'], array( 'staff', 'system', 'table', 'bay', 'room' ), true ) ) {
			$update['kind'] = (string) $body['kind'];
		}
		if ( isset( $body['capacity'] ) ) {
			$update['capacity'] = max( 1, min( 50, absint( $body['capacity'] ) ) );
		}
		if ( isset( $body['specialty'] ) ) {
			$update['specialty'] = sanitize_text_field( (string) $body['specialty'] );
		}
		if ( isset( $body['isActive'] ) ) {
			$update['is_active'] = $body['isActive'] ? 1 : 0;
		}
		if ( ! empty( $update ) ) {
			$wpdb->update( $tbl, $update, array( 'id' => $raw_id ) );
		}

		$meta_keys = array( 'zone', 'seats', 'tableCode', 'price', 'pricingBasis', 'discountPercent', 'durationMinutes', 'description', 'amenities', 'serviceIds', 'minOrderAmount', 'deviceType', 'bookingMode', 'depositPercent', 'freeCancelHours', 'noShowPenaltyPercent', 'customKindLabel', 'allowInPersonPayment', 'serviceOverrides' );
		$touched   = false;
		foreach ( $meta_keys as $mk ) {
			if ( array_key_exists( $mk, $body ) ) {
				$touched = true;
				break;
			}
		}
		if ( $touched ) {
			$meta_map = get_option( 'kk_resource_seating_meta', array() );
			$meta_map = is_array( $meta_map ) ? $meta_map : array();
			$current  = isset( $meta_map[ $raw_id ] ) && is_array( $meta_map[ $raw_id ] ) ? $meta_map[ $raw_id ] : array();
			if ( array_key_exists( 'customKindLabel', $body ) ) {
				$lbl = sanitize_text_field( (string) ( $body['customKindLabel'] ?? '' ) );
				if ( $lbl !== '' ) { $current['customKindLabel'] = $lbl; } else { unset( $current['customKindLabel'] ); }
			}
			if ( isset( $body['zone'] ) ) {
				$current['zone'] = in_array( (string) $body['zone'], array( 'indoor', 'outdoor' ), true ) ? (string) $body['zone'] : '';
			}
			if ( isset( $body['seats'] ) ) {
				$current['seats'] = max( 1, min( 20, absint( $body['seats'] ) ) );
			}
			if ( isset( $body['tableCode'] ) ) {
				$current['tableCode'] = sanitize_text_field( (string) $body['tableCode'] );
			}
			if ( isset( $body['price'] ) ) {
				$current['price'] = max( 0, absint( $body['price'] ) );
			}
			if ( isset( $body['pricingBasis'] ) && in_array( (string) $body['pricingBasis'], array( 'per_table', 'per_person' ), true ) ) {
				$current['pricingBasis'] = (string) $body['pricingBasis'];
			}
			if ( isset( $body['discountPercent'] ) ) {
				$current['discountPercent'] = max( 0, min( 90, absint( $body['discountPercent'] ) ) );
			}
			if ( isset( $body['durationMinutes'] ) ) {
				$current['durationMinutes'] = max( 15, min( 720, absint( $body['durationMinutes'] ) ) );
			}
			if ( isset( $body['description'] ) ) {
				$current['description'] = sanitize_text_field( (string) $body['description'] );
			}
			if ( isset( $body['minOrderAmount'] ) ) {
				$current['minOrderAmount'] = max( 0, absint( $body['minOrderAmount'] ) );
			}
			if ( isset( $body['deviceType'] ) && in_array( (string) $body['deviceType'], array( 'pc', 'ps5', 'ps4', 'xbox_series', 'vr', 'other' ), true ) ) {
				$current['deviceType'] = (string) $body['deviceType'];
			}
			if ( isset( $body['bookingMode'] ) && in_array( (string) $body['bookingMode'], array( 'instant', 'approval' ), true ) ) {
				$current['bookingMode'] = (string) $body['bookingMode'];
			}
			if ( array_key_exists( 'depositPercent', $body ) ) {
				$val = min( 100, absint( $body['depositPercent'] ?? 0 ) );
				if ( $val > 0 ) { $current['depositPercent'] = $val; } else { unset( $current['depositPercent'] ); }
			}
			if ( array_key_exists( 'freeCancelHours', $body ) ) {
				$val = min( 168, absint( $body['freeCancelHours'] ?? 0 ) );
				if ( $val > 0 ) { $current['freeCancelHours'] = $val; } else { unset( $current['freeCancelHours'] ); }
			}
			if ( array_key_exists( 'noShowPenaltyPercent', $body ) ) {
				$val = min( 100, absint( $body['noShowPenaltyPercent'] ?? 0 ) );
				if ( $val > 0 ) { $current['noShowPenaltyPercent'] = $val; } else { unset( $current['noShowPenaltyPercent'] ); }
			}
			if ( isset( $body['amenities'] ) && is_array( $body['amenities'] ) ) {
				$clean_list = array();
				foreach ( array_slice( $body['amenities'], 0, 12 ) as $am ) {
					$val = sanitize_text_field( (string) $am );
					if ( $val !== '' ) {
						$clean_list[] = $val;
					}
				}
				$current['amenities'] = $clean_list;
			}
			if ( array_key_exists( 'serviceIds', $body ) ) {
				$clean_svc_ids = array();
				if ( is_array( $body['serviceIds'] ) ) {
					foreach ( array_slice( $body['serviceIds'], 0, 40 ) as $sid ) {
						$val = sanitize_text_field( (string) $sid );
						if ( $val !== '' && ! in_array( $val, $clean_svc_ids, true ) ) {
							$clean_svc_ids[] = $val;
						}
					}
				}
				if ( ! empty( $clean_svc_ids ) ) {
					$current['serviceIds'] = $clean_svc_ids;
				} else {
					unset( $current['serviceIds'] );
				}
			}
			if ( array_key_exists( 'allowInPersonPayment', $body ) ) { $m = KK_WP_Sync::sanitize_payment_mode( $body['allowInPersonPayment'] ); if ( 'inherit' !== $m ) { $current['allowInPersonPayment'] = $m; } else { unset( $current['allowInPersonPayment'] ); } }
			if ( array_key_exists( 'serviceOverrides', $body ) ) { $ov = KK_WP_Sync::sanitize_service_overrides( $body['serviceOverrides'] ); if ( ! empty( $ov ) ) { $current['serviceOverrides'] = $ov; } else { unset( $current['serviceOverrides'] ); } }
			$meta_map[ $raw_id ] = $current;
			update_option( 'kk_resource_seating_meta', $meta_map, false );
		}

		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_delete_resource( WP_REST_Request $request ) {
		global $wpdb;
		$actor  = KK_Security::get_actor_context( $request );
		$raw_id = absint( str_replace( 'res-', '', (string) $request->get_param( 'id' ) ) );
		$tbl    = $wpdb->prefix . 'kk_resources';
		$row    = $wpdb->get_row( $wpdb->prepare( "SELECT tenant_id FROM {$tbl} WHERE id = %d", $raw_id ), ARRAY_A );
		if ( ! $row ) {
			return new WP_Error( 'kk_not_found', 'منبع یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) $row['tenant_id'] );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$wpdb->delete( $tbl, array( 'id' => $raw_id ), array( '%d' ) );
		$meta_map = get_option( 'kk_resource_seating_meta', array() );
		if ( is_array( $meta_map ) && isset( $meta_map[ $raw_id ] ) ) {
			unset( $meta_map[ $raw_id ] );
			update_option( 'kk_resource_seating_meta', $meta_map, false );
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_create_gallery_item( WP_REST_Request $request ) {
		$actor     = KK_Security::get_actor_context( $request );
		$body      = $request->get_json_params();
		$tenant_id = sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) );
		$post_tid  = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );

		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$safe_img = KK_Security::sanitize_safe_image_src( (string) ( $body['imageUrl'] ?? '' ), '' );
		if ( '' === $safe_img ) {
			return new WP_Error( 'kk_invalid_image', 'نشانی تصویر معتبر نیست.', array( 'status' => 422 ) );
		}
		$title        = sanitize_text_field( (string) ( $body['title'] ?? 'نمونه‌کار' ) );
		$caption      = sanitize_text_field( (string) ( $body['caption'] ?? '' ) );
		$raw_type     = sanitize_key( (string) ( $body['galleryType'] ?? 'gallery' ) );
		$gallery_type = in_array( $raw_type, array( 'portfolio', 'gallery' ), true ) ? $raw_type : 'gallery';
		$service_name = sanitize_text_field( (string) ( $body['serviceName'] ?? '' ) );
		$item_id      = wp_insert_post(
			array(
				'post_type'   => 'kk_gallery',
				'post_status' => 'publish',
				'post_title'  => $title,
			),
			true
		);
		if ( is_wp_error( $item_id ) ) {
			return $item_id;
		}
		$canonical_tid = 'wp-tenant-' . $post_tid;
		update_post_meta( $item_id, '_kk_tenant_id', $canonical_tid );
		update_post_meta( $item_id, '_kk_caption', $caption );
		update_post_meta( $item_id, '_kk_image_url', $safe_img );
		update_post_meta( $item_id, '_kk_gallery_type', $gallery_type );
		update_post_meta( $item_id, '_kk_service_name', $service_name );
		update_post_meta( $item_id, '_kk_is_visible', '1' );
		$safe_imgs = isset( $body['images'] ) ? KK_WP_Sync::sanitize_gallery_images( $safe_img, $body['images'] ) : array();
		if ( ! empty( $safe_imgs ) ) { update_post_meta( $item_id, '_kk_images', wp_json_encode( $safe_imgs, JSON_UNESCAPED_UNICODE ) ); }

		$created_item = array(
			'id'          => 'wp-gallery-' . $item_id,
			'tenantId'    => $canonical_tid,
			'title'       => $title,
			'caption'     => $caption,
			'imageUrl'    => $safe_img,
			'galleryType' => $gallery_type,
			'isVisible'   => true,
			'createdAt'   => gmdate( 'c' ),
		);
		if ( '' !== $service_name ) {
			$created_item['serviceName'] = $service_name;
		}
		if ( ! empty( $safe_imgs ) ) { $created_item['images'] = $safe_imgs; }

		return new WP_REST_Response(
			array(
				'ok'   => true,
				'item' => $created_item,
			),
			201
		);
	}

	public static function handle_update_gallery_item( WP_REST_Request $request ) {
		$actor   = KK_Security::get_actor_context( $request );
		$item_id = absint( str_replace( 'wp-gallery-', '', (string) $request->get_param( 'id' ) ) );
		if ( $item_id <= 0 || 'kk_gallery' !== get_post_type( $item_id ) ) {
			return new WP_Error( 'kk_not_found', 'آیتم گالری یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $item_id, '_kk_tenant_id', true ) );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$body = $request->get_json_params();
		if ( isset( $body['title'] ) ) {
			wp_update_post(
				array(
					'ID'         => $item_id,
					'post_title' => sanitize_text_field( (string) $body['title'] ),
				)
			);
		}
		if ( isset( $body['caption'] ) ) {
			update_post_meta( $item_id, '_kk_caption', sanitize_text_field( (string) $body['caption'] ) );
		}
		if ( isset( $body['galleryType'] ) && in_array( sanitize_key( (string) $body['galleryType'] ), array( 'portfolio', 'gallery' ), true ) ) {
			update_post_meta( $item_id, '_kk_gallery_type', sanitize_key( (string) $body['galleryType'] ) );
		}
		if ( array_key_exists( 'serviceName', $body ) ) {
			update_post_meta( $item_id, '_kk_service_name', sanitize_text_field( (string) ( $body['serviceName'] ?? '' ) ) );
		}
		if ( isset( $body['isVisible'] ) ) {
			update_post_meta( $item_id, '_kk_is_visible', $body['isVisible'] ? '1' : '0' );
		}
		if ( array_key_exists( 'images', $body ) ) {
			$cover = KK_Security::sanitize_safe_image_src( (string) ( $body['imageUrl'] ?? get_post_meta( $item_id, '_kk_image_url', true ) ), '' );
			$clean_imgs = KK_WP_Sync::sanitize_gallery_images( $cover, $body['images'] );
			update_post_meta( $item_id, '_kk_images', wp_json_encode( $clean_imgs, JSON_UNESCAPED_UNICODE ) );
			if ( ! empty( $clean_imgs[0] ) ) { update_post_meta( $item_id, '_kk_image_url', $clean_imgs[0] ); }
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_delete_gallery_item( WP_REST_Request $request ) {
		$actor   = KK_Security::get_actor_context( $request );
		$item_id = absint( str_replace( 'wp-gallery-', '', (string) $request->get_param( 'id' ) ) );
		if ( $item_id <= 0 || 'kk_gallery' !== get_post_type( $item_id ) ) {
			return new WP_Error( 'kk_not_found', 'آیتم گالری یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $item_id, '_kk_tenant_id', true ) );
		if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		wp_delete_post( $item_id, true );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	/**
	 * Server-side Media Upload using WordPress Media Library (blocks SVG/HTML & enforces 3MB max).
	 */
	public static function handle_media_upload( WP_REST_Request $request ) {
		$actor     = KK_Security::get_actor_context( $request );
		$tenant_id = sanitize_text_field( (string) $request->get_param( 'tenantId' ) );
		if ( '' !== $tenant_id ) {
			$post_tid = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );
			if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
				return new WP_Error( 'kk_forbidden', 'دسترسی آپلود برای این کسب‌وکار مجاز نیست.', array( 'status' => 403 ) );
			}
		} elseif ( 'admin' !== $actor['role'] ) {
			return new WP_Error( 'kk_forbidden', 'شناسه کسب‌وکار الزامی است.', array( 'status' => 403 ) );
		}

		$files = $request->get_file_params();
		if ( empty( $files['file'] ) || ! is_array( $files['file'] ) ) {
			return new WP_Error( 'kk_missing_file', 'فایل تصویری ارسال نشده است.', array( 'status' => 400 ) );
		}

		$file = $files['file'];
		if ( ! isset( $file['error'] ) || UPLOAD_ERR_OK !== (int) $file['error'] ) {
			return new WP_Error( 'kk_upload_error', 'آپلود فایل توسط سرور ناقص انجام شد.', array( 'status' => 400 ) );
		}
		if ( ! isset( $file['size'] ) || (int) $file['size'] <= 0 || (int) $file['size'] > 3 * 1024 * 1024 ) {
			return new WP_Error( 'kk_file_size', 'حجم تصویر باید بین ۱ بایت تا ۳ مگابایت باشد.', array( 'status' => 422 ) );
		}

		$allowed_mimes = array(
			'jpg|jpeg|jpe' => 'image/jpeg',
			'png'          => 'image/png',
			'webp'         => 'image/webp',
		);

		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';

		$uploaded = wp_handle_upload(
			$file,
			array(
				'test_form' => false,
				'mimes'     => $allowed_mimes,
			)
		);

		if ( isset( $uploaded['error'] ) ) {
			return new WP_Error( 'kk_upload_error', sanitize_text_field( (string) $uploaded['error'] ), array( 'status' => 422 ) );
		}

		$attach_id = wp_insert_attachment(
			array(
				'guid'           => $uploaded['url'],
				'post_mime_type' => $uploaded['type'],
				'post_title'     => sanitize_text_field( (string) ( $request->get_param( 'altText' ) ?: 'KeyKhalie Upload' ) ),
				'post_status'    => 'inherit',
			),
			$uploaded['file']
		);

		if ( ! is_wp_error( $attach_id ) ) {
			$meta = wp_generate_attachment_metadata( $attach_id, $uploaded['file'] );
			wp_update_attachment_metadata( $attach_id, $meta );
		}

		return new WP_REST_Response(
			array(
				'ok'        => true,
				'id'        => is_wp_error( $attach_id ) ? 0 : (int) $attach_id,
				'url'       => esc_url_raw( $uploaded['url'] ),
				'mimeType'  => sanitize_text_field( $uploaded['type'] ),
				'sizeBytes' => (int) $file['size'],
			),
			201
		);
	}

	public static function handle_list_appointments( WP_REST_Request $request ) {
		global $wpdb;
		$actor        = KK_Security::get_actor_context( $request );
		$tbl_bookings = $wpdb->prefix . 'kk_bookings';

		if ( 'admin' === $actor['role'] ) {
			$rows = $wpdb->get_results( "SELECT * FROM {$tbl_bookings} ORDER BY created_at DESC LIMIT 300", ARRAY_A );
		} elseif ( 'manager' === $actor['role'] ) {
			$tenant_id = sanitize_text_field( (string) $request->get_param( 'tenantId' ) );
			$post_tid  = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );
			if ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) {
				return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
			}
			$rows = $wpdb->get_results(
				$wpdb->prepare( "SELECT * FROM {$tbl_bookings} WHERE tenant_id = %s ORDER BY booking_date DESC, start_time ASC LIMIT 300", 'wp-tenant-' . $post_tid ),
				ARRAY_A
			);
		} else {
			$rows = $wpdb->get_results(
				$wpdb->prepare( "SELECT * FROM {$tbl_bookings} WHERE customer_id = %s ORDER BY created_at DESC LIMIT 200", $actor['user_id'] ),
				ARRAY_A
			);
		}

		$out = array();
		foreach ( (array) $rows as $r ) {
			$out[] = array(
				'id'              => 'wp-appt-' . $r['id'],
				'trackingCode'    => $r['tracking_code'],
				'tenantId'        => $r['tenant_id'],
				'serviceId'       => $r['service_id'],
				'serviceName'     => $r['service_name'],
				'resourceId'      => $r['resource_id'],
				'resourceName'    => $r['resource_name'],
				'staffName'       => $r['resource_name'],
				'customerId'      => $r['customer_id'],
				'customerName'    => $r['customer_name'],
				'customerPhone'   => $r['customer_phone'],
				'date'            => $r['booking_date'],
				'startTime'       => $r['start_time'],
				'endTime'         => $r['end_time'],
				'durationMinutes' => (int) $r['duration_minutes'],
				'price'           => (int) $r['price'],
				'status'          => $r['status'],
				'paymentStatus'   => $r['payment_status'],
				'note'            => $r['note'],
				'createdAt'       => mysql2date( 'c', $r['created_at'] ) ?: gmdate( 'c' ),
			);
		}
		return rest_ensure_response( $out );
	}

	public static function handle_create_appointment( WP_REST_Request $request ) {
		$actor = KK_Security::get_actor_context( $request );
		$ip    = KK_Security::get_client_ip( $request );
		if ( ! KK_Security::check_rate_limit( 'create_appointment', $actor['user_id'] . '|' . $ip, 15, 15 * MINUTE_IN_SECONDS ) ) {
			return new WP_Error( 'kk_rate_limited', 'تعداد درخواست‌های ثبت نوبت بیش از حد مجاز است. لطفاً دقایقی دیگر تلاش کنید.', array( 'status' => 429 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'اطلاعات نوبت نامعتبر است.', array( 'status' => 400 ) );
		}

		// Never trust client-supplied payment status; only server-side payment callbacks may verify payment.
		$body['paymentVerified'] = false;
		$is_manual_by_manager    = ! empty( $body['isManualByManager'] );
		if ( $is_manual_by_manager ) {
			$post_tid = KK_Booking_Engine::resolve_tenant_post_id( sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) ) );
			if ( 'admin' !== $actor['role'] && ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) ) {
				return new WP_Error( 'kk_forbidden', 'ثبت نوبت دستی فقط توسط مدیر همان کسب‌وکار مجاز است.', array( 'status' => 403 ) );
			}
			$manual_name  = sanitize_text_field( (string) ( $body['customerName'] ?? '' ) );
			$manual_phone = preg_replace( '/[^0-9+]/', '', (string) ( $body['customerPhone'] ?? '' ) );
			if ( mb_strlen( $manual_name ) < 2 || strlen( $manual_phone ) < 8 ) {
				return new WP_Error( 'kk_validation', 'نام و شماره موبایل معتبر مشتری برای ثبت دستی الزامی است.', array( 'status' => 422 ) );
			}
			$body['customerName']  = $manual_name;
			$body['customerPhone'] = $manual_phone;
			$body['customerId']    = 'walkin-' . md5( $manual_phone );
		} else {
			$body['customerId'] = $actor['user_id'];
			if ( empty( $body['customerName'] ) && 0 === strpos( $actor['user_id'], 'wp-' ) ) {
				$u = get_user_by( 'id', absint( substr( $actor['user_id'], 3 ) ) );
				if ( $u instanceof WP_User ) {
					$body['customerName']  = $u->display_name ?: $u->user_login;
					$body['customerPhone'] = (string) get_user_meta( $u->ID, '_kk_phone', true ) ?: $u->user_login;
				}
			}
		}

		$result = KK_Booking_Engine::create_booking( $body );
		if ( is_wp_error( $result ) ) {
			return $result;
		}

		return new WP_REST_Response(
			array(
				'ok'          => true,
				'appointment' => $result,
			),
			201
		);
	}

	public static function handle_update_current_user( WP_REST_Request $request ) {
		$actor = KK_Security::get_actor_context( $request );
		$body  = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'بدنه درخواست نامعتبر است.', array( 'status' => 400 ) );
		}
		if ( 0 !== strpos( $actor['user_id'], 'wp-' ) ) {
			return new WP_Error( 'kk_forbidden', 'کاربر احراز هویت شده یافت نشد.', array( 'status' => 403 ) );
		}
		$wp_uid = absint( substr( $actor['user_id'], 3 ) );
		$user   = get_user_by( 'id', $wp_uid );
		if ( ! ( $user instanceof WP_User ) ) {
			return new WP_Error( 'kk_not_found', 'حساب کاربری یافت نشد.', array( 'status' => 404 ) );
		}

		$user_update = array( 'ID' => $wp_uid );
		$should_save = false;
		if ( isset( $body['name'] ) && '' !== trim( (string) $body['name'] ) ) {
			$user_update['display_name'] = mb_substr( sanitize_text_field( (string) $body['name'] ), 0, 80 );
			$should_save                 = true;
		}
		if ( isset( $body['email'] ) ) {
			$email = sanitize_email( (string) $body['email'] );
			if ( '' === (string) $body['email'] || is_email( $email ) ) {
				$user_update['user_email'] = $email;
				$should_save               = true;
			}
		}
		if ( $should_save ) {
			wp_update_user( $user_update );
		}

		$meta_text_map = array(
			'city'           => '_kk_city',
			'birthDate'      => '_kk_birth_date',
			'specialtyTitle' => '_kk_specialty_title',
		);
		foreach ( $meta_text_map as $json_k => $meta_k ) {
			if ( array_key_exists( $json_k, $body ) ) {
				update_user_meta( $wp_uid, $meta_k, mb_substr( sanitize_text_field( (string) ( $body[ $json_k ] ?? '' ) ), 0, 80 ) );
			}
		}
		if ( array_key_exists( 'bio', $body ) ) {
			update_user_meta( $wp_uid, '_kk_bio', mb_substr( sanitize_textarea_field( (string) ( $body['bio'] ?? '' ) ), 0, 500 ) );
		}
		if ( array_key_exists( 'avatarImage', $body ) ) {
			$safe_avatar = KK_Security::sanitize_safe_image_src( (string) ( $body['avatarImage'] ?? '' ), '' );
			update_user_meta( $wp_uid, '_kk_avatar_image', $safe_avatar );
		}
		if ( isset( $body['favoriteTenantIds'] ) && is_array( $body['favoriteTenantIds'] ) ) {
			$clean_favs = array();
			foreach ( array_slice( $body['favoriteTenantIds'], 0, 60 ) as $tid ) {
				$clean_tid = sanitize_text_field( (string) $tid );
				if ( '' !== $clean_tid && ! in_array( $clean_tid, $clean_favs, true ) ) {
					$clean_favs[] = $clean_tid;
				}
			}
			update_user_meta( $wp_uid, '_kk_favorite_tenants', wp_json_encode( $clean_favs, JSON_UNESCAPED_UNICODE ) );
		}

		$updated = get_user_by( 'id', $wp_uid );
		$favs    = json_decode( (string) get_user_meta( $wp_uid, '_kk_favorite_tenants', true ), true );
		return rest_ensure_response(
			array(
				'ok'   => true,
				'user' => array(
					'id'                => 'wp-' . $wp_uid,
					'name'              => $updated ? $updated->display_name : $user->display_name,
					'phone'             => (string) get_user_meta( $wp_uid, '_kk_phone', true ) ?: $user->user_login,
					'email'             => $updated ? $updated->user_email : '',
					'city'              => (string) get_user_meta( $wp_uid, '_kk_city', true ),
					'bio'               => (string) get_user_meta( $wp_uid, '_kk_bio', true ),
					'birthDate'         => (string) get_user_meta( $wp_uid, '_kk_birth_date', true ),
					'specialtyTitle'    => (string) get_user_meta( $wp_uid, '_kk_specialty_title', true ),
					'avatarImage'       => (string) get_user_meta( $wp_uid, '_kk_avatar_image', true ),
					'favoriteTenantIds' => is_array( $favs ) ? $favs : array(),
					'role'              => $actor['role'],
				),
			)
		);
	}

	public static function handle_patch_appointment( WP_REST_Request $request ) {
		global $wpdb;
		$actor   = KK_Security::get_actor_context( $request );
		$row_id  = absint( str_replace( 'wp-appt-', '', (string) $request->get_param( 'id' ) ) );
		$tbl     = $wpdb->prefix . 'kk_bookings';
		$booking = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$tbl} WHERE id = %d", $row_id ), ARRAY_A );
		if ( ! $booking ) {
			return new WP_Error( 'kk_not_found', 'نوبت یافت نشد.', array( 'status' => 404 ) );
		}

		$post_tid     = KK_Booking_Engine::resolve_tenant_post_id( (string) $booking['tenant_id'] );
		$is_owner_mgr = $post_tid > 0 && KK_Security::actor_owns_tenant( $actor, $post_tid );
		$is_customer  = (string) $booking['customer_id'] === $actor['user_id'];

		if ( 'admin' !== $actor['role'] && ! $is_owner_mgr && ! $is_customer ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی به این نوبت مجاز نیست.', array( 'status' => 403 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'بدنه درخواست نامعتبر است.', array( 'status' => 400 ) );
		}

		// Reschedule request
		if ( isset( $body['date'] ) && isset( $body['startTime'] ) ) {
			$res = KK_Booking_Engine::reschedule_booking(
				$row_id,
				sanitize_text_field( (string) $body['date'] ),
				sanitize_text_field( (string) $body['startTime'] ),
				sanitize_text_field( (string) ( $body['resourceId'] ?? '' ) )
			);
			if ( is_wp_error( $res ) ) {
				return $res;
			}
			return rest_ensure_response( array( 'ok' => true, 'appointment' => $res ) );
		}

		// Status transition check
		if ( isset( $body['status'] ) ) {
			$next_status = sanitize_key( (string) $body['status'] );
			if ( ! in_array( $next_status, array( 'pending', 'confirmed', 'completed', 'cancelled' ), true ) ) {
				return new WP_Error( 'kk_validation', 'وضعیت نوبت معتبر نیست.', array( 'status' => 422 ) );
			}
			if ( ! $is_owner_mgr && 'admin' !== $actor['role'] && 'cancelled' !== $next_status ) {
				return new WP_Error( 'kk_forbidden', 'مشتری فقط مجاز به لغو نوبت خود است.', array( 'status' => 403 ) );
			}
			$wpdb->update(
				$tbl,
				array(
					'status'     => $next_status,
					'updated_at' => current_time( 'mysql', true ),
				),
				array( 'id' => $row_id ),
				array( '%s', '%s' ),
				array( '%d' )
			);
			if ( (int) $booking['post_id'] > 0 ) {
				update_post_meta( (int) $booking['post_id'], '_kk_status', $next_status );
			}
		}

		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_create_review( WP_REST_Request $request ) {
		global $wpdb;
		$actor          = KK_Security::get_actor_context( $request );
		$body           = $request->get_json_params();
		$appointment_id = sanitize_text_field( (string) ( $body['appointmentId'] ?? '' ) );
		$rating         = min( 5, max( 1, absint( $body['rating'] ?? 0 ) ) );
		$comment        = sanitize_textarea_field( (string) ( $body['comment'] ?? '' ) );

		if ( mb_strlen( $comment ) < 4 || '' === $appointment_id ) {
			return new WP_Error( 'kk_validation', 'نظر و امتیاز معتبر وارد کنید.', array( 'status' => 422 ) );
		}

		$row_id  = absint( str_replace( 'wp-appt-', '', $appointment_id ) );
		$tbl     = $wpdb->prefix . 'kk_bookings';
		$booking = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$tbl} WHERE id = %d", $row_id ), ARRAY_A );
		if ( ! $booking || (string) $booking['customer_id'] !== $actor['user_id'] || 'completed' !== $booking['status'] ) {
			return new WP_Error( 'kk_forbidden', 'ثبت نظر فقط برای نوبت‌های تکمیل‌شده خودتان مجاز است.', array( 'status' => 403 ) );
		}

		$rev_id = wp_insert_post(
			array(
				'post_type'    => 'kk_review',
				'post_status'  => 'publish',
				'post_title'   => $booking['customer_name'] . ' (' . $rating . '/5)',
				'post_content' => $comment,
			),
			true
		);
		if ( is_wp_error( $rev_id ) ) {
			return $rev_id;
		}
		update_post_meta( $rev_id, '_kk_tenant_id', $booking['tenant_id'] );
		update_post_meta( $rev_id, '_kk_appointment_id', $appointment_id );
		update_post_meta( $rev_id, '_kk_customer_id', $actor['user_id'] );
		update_post_meta( $rev_id, '_kk_customer_name', $booking['customer_name'] );
		update_post_meta( $rev_id, '_kk_rating', $rating );

		return new WP_REST_Response( array( 'ok' => true, 'id' => 'wp-review-' . $rev_id ), 201 );
	}

	public static function handle_create_waitlist( WP_REST_Request $request ) {
		return KK_Growth_API::create_waitlist( $request );
	}

	public static function handle_list_tickets( WP_REST_Request $request ): WP_REST_Response {
		$actor   = KK_Security::get_actor_context( $request );
		$tickets = get_posts(
			array(
				'post_type'      => 'kk_ticket',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
			)
		);

		$out = array();
		foreach ( $tickets as $tk ) {
			$manager_uid = (string) get_post_meta( $tk->ID, '_kk_manager_user_id', true );
			$tid         = (string) get_post_meta( $tk->ID, '_kk_tenant_id', true );
			$post_tid    = KK_Booking_Engine::resolve_tenant_post_id( $tid );
			if ( 'admin' !== $actor['role'] && $manager_uid !== $actor['user_id'] && ! ( $post_tid > 0 && KK_Security::actor_owns_tenant( $actor, $post_tid ) ) ) {
				continue;
			}
			$replies = json_decode( (string) get_post_meta( $tk->ID, '_kk_replies_json', true ), true );
			$out[]   = array(
				'id'            => 'wp-ticket-' . $tk->ID,
				'ticketCode'    => sanitize_text_field( (string) get_post_meta( $tk->ID, '_kk_ticket_code', true ) ),
				'tenantId'      => $tid,
				'tenantName'    => sanitize_text_field( (string) get_post_meta( $tk->ID, '_kk_tenant_name', true ) ),
				'managerUserId' => $manager_uid,
				'managerName'   => sanitize_text_field( (string) get_post_meta( $tk->ID, '_kk_manager_name', true ) ),
				'subject'       => sanitize_text_field( $tk->post_title ),
				'category'      => sanitize_key( (string) get_post_meta( $tk->ID, '_kk_category', true ) ?: 'technical' ),
				'priority'      => sanitize_key( (string) get_post_meta( $tk->ID, '_kk_priority', true ) ?: 'normal' ),
				'status'        => sanitize_key( (string) get_post_meta( $tk->ID, '_kk_status', true ) ?: 'open' ),
				'replies'       => is_array( $replies ) ? $replies : array(),
				'createdAt'     => get_post_time( 'c', true, $tk ) ?: gmdate( 'c' ),
				'updatedAt'     => get_post_modified_time( 'c', true, $tk ) ?: gmdate( 'c' ),
			);
		}

		return rest_ensure_response( $out );
	}

	public static function handle_create_ticket( WP_REST_Request $request ) {
		$actor = KK_Security::get_actor_context( $request );
		$body  = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'بدنه درخواست نامعتبر است.', array( 'status' => 400 ) );
		}

		$tenant_id = sanitize_text_field( (string) ( $body['tenantId'] ?? '' ) );
		$post_tid  = KK_Booking_Engine::resolve_tenant_post_id( $tenant_id );
		if ( 'admin' !== $actor['role'] && ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) ) {
			return new WP_Error( 'kk_forbidden', 'ثبت تیکت فقط برای کسب‌وکار خودتان مجاز است.', array( 'status' => 403 ) );
		}

		$subject = sanitize_text_field( (string) ( $body['subject'] ?? '' ) );
		$message = sanitize_textarea_field( (string) ( $body['message'] ?? '' ) );
		if ( mb_strlen( $subject ) < 4 || mb_strlen( $message ) < 10 ) {
			return new WP_Error( 'kk_validation', 'عنوان و متن تیکت باید کامل وارد شود.', array( 'status' => 422 ) );
		}

		$code    = KK_Security::generate_code( 'TK-', 5 );
		$post_id = wp_insert_post(
			array(
				'post_type'   => 'kk_ticket',
				'post_status' => 'publish',
				'post_title'  => $subject,
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return $post_id;
		}

		$replies = array(
			array(
				'id'         => 'rep-' . time(),
				'senderRole' => 'admin' === $actor['role'] ? 'admin' : 'manager',
				'senderName' => sanitize_text_field( (string) ( $body['managerName'] ?? 'مدیر کسب‌وکار' ) ),
				'message'    => $message,
				'createdAt'  => gmdate( 'c' ),
			),
		);

		update_post_meta( $post_id, '_kk_ticket_code', $code );
		update_post_meta( $post_id, '_kk_tenant_id', $post_tid > 0 ? 'wp-tenant-' . $post_tid : $tenant_id );
		update_post_meta( $post_id, '_kk_tenant_name', sanitize_text_field( (string) ( $body['tenantName'] ?? get_the_title( $post_tid ) ) ) );
		update_post_meta( $post_id, '_kk_manager_user_id', $actor['user_id'] );
		update_post_meta( $post_id, '_kk_manager_name', sanitize_text_field( (string) ( $body['managerName'] ?? '' ) ) );
		update_post_meta( $post_id, '_kk_category', sanitize_key( (string) ( $body['category'] ?? 'technical' ) ) );
		update_post_meta( $post_id, '_kk_priority', sanitize_key( (string) ( $body['priority'] ?? 'normal' ) ) );
		update_post_meta( $post_id, '_kk_status', 'open' );
		update_post_meta( $post_id, '_kk_replies_json', wp_json_encode( $replies, JSON_UNESCAPED_UNICODE ) );

		return new WP_REST_Response(
			array(
				'ok'         => true,
				'id'         => 'wp-ticket-' . $post_id,
				'ticketCode' => $code,
			),
			201
		);
	}

	public static function handle_reply_ticket( WP_REST_Request $request ) {
		$actor     = KK_Security::get_actor_context( $request );
		$ticket_id = absint( str_replace( 'wp-ticket-', '', (string) $request->get_param( 'id' ) ) );
		if ( $ticket_id <= 0 || 'kk_ticket' !== get_post_type( $ticket_id ) ) {
			return new WP_Error( 'kk_not_found', 'تیکت یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $ticket_id, '_kk_tenant_id', true ) );
		if ( 'admin' !== $actor['role'] && ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}

		$body    = $request->get_json_params();
		$message = sanitize_textarea_field( (string) ( $body['message'] ?? '' ) );
		if ( mb_strlen( $message ) < 3 ) {
			return new WP_Error( 'kk_validation', 'متن پاسخ بسیار کوتاه است.', array( 'status' => 422 ) );
		}

		$replies = json_decode( (string) get_post_meta( $ticket_id, '_kk_replies_json', true ), true );
		if ( ! is_array( $replies ) ) {
			$replies = array();
		}
		$sender_role = 'admin' === $actor['role'] ? 'admin' : 'manager';
		$replies[]   = array(
			'id'         => 'rep-' . time(),
			'senderRole' => $sender_role,
			'senderName' => 'admin' === $sender_role ? 'پشتیبانی کی خالیه' : 'مدیر کسب‌وکار',
			'message'    => $message,
			'createdAt'  => gmdate( 'c' ),
		);

		update_post_meta( $ticket_id, '_kk_replies_json', wp_json_encode( $replies, JSON_UNESCAPED_UNICODE ) );
		update_post_meta( $ticket_id, '_kk_status', 'admin' === $sender_role ? 'answered' : 'open' );

		return rest_ensure_response( array( 'ok' => true, 'replies' => $replies ) );
	}

	public static function handle_patch_ticket( WP_REST_Request $request ) {
		$actor     = KK_Security::get_actor_context( $request );
		$ticket_id = absint( str_replace( 'wp-ticket-', '', (string) $request->get_param( 'id' ) ) );
		if ( $ticket_id <= 0 || 'kk_ticket' !== get_post_type( $ticket_id ) ) {
			return new WP_Error( 'kk_not_found', 'تیکت یافت نشد.', array( 'status' => 404 ) );
		}
		$post_tid = KK_Booking_Engine::resolve_tenant_post_id( (string) get_post_meta( $ticket_id, '_kk_tenant_id', true ) );
		if ( 'admin' !== $actor['role'] && ( $post_tid <= 0 || ! KK_Security::actor_owns_tenant( $actor, $post_tid ) ) ) {
			return new WP_Error( 'kk_forbidden', 'دسترسی غیرمجاز.', array( 'status' => 403 ) );
		}
		$body   = $request->get_json_params();
		$status = sanitize_key( (string) ( $body['status'] ?? '' ) );
		if ( ! in_array( $status, array( 'open', 'answered', 'closed' ), true ) ) {
			return new WP_Error( 'kk_validation', 'وضعیت تیکت معتبر نیست.', array( 'status' => 422 ) );
		}
		if ( 'admin' !== $actor['role'] && 'closed' !== $status ) {
			return new WP_Error( 'kk_forbidden', 'مدیر فقط مجاز به بستن تیکت است.', array( 'status' => 403 ) );
		}
		update_post_meta( $ticket_id, '_kk_status', $status );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	public static function handle_list_contact_messages(): WP_REST_Response {
		$posts = get_posts(
			array(
				'post_type'      => 'kk_contact_msg',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
			)
		);
		$out = array();
		foreach ( $posts as $p ) {
			$out[] = array(
				'id'        => 'wp-msg-' . $p->ID,
				'name'      => sanitize_text_field( (string) get_post_meta( $p->ID, '_kk_sender_name', true ) ),
				'phone'     => sanitize_text_field( (string) get_post_meta( $p->ID, '_kk_sender_phone', true ) ),
				'email'     => sanitize_email( (string) get_post_meta( $p->ID, '_kk_sender_email', true ) ),
				'subject'   => sanitize_text_field( $p->post_title ),
				'message'   => sanitize_textarea_field( wp_strip_all_tags( $p->post_content ) ),
				'status'    => sanitize_key( (string) get_post_meta( $p->ID, '_kk_status', true ) ?: 'new' ),
				'createdAt' => get_post_time( 'c', true, $p ) ?: gmdate( 'c' ),
			);
		}
		return rest_ensure_response( $out );
	}

	public static function handle_create_contact_message( WP_REST_Request $request ) {
		$ip = KK_Security::get_client_ip( $request );
		if ( ! KK_Security::check_rate_limit( 'contact_msg', $ip, 5, 15 * MINUTE_IN_SECONDS ) ) {
			return new WP_Error( 'kk_rate_limited', 'تعداد پیام‌های ارسالی بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.', array( 'status' => 429 ) );
		}

		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new WP_Error( 'kk_invalid_body', 'پیام نامعتبر است.', array( 'status' => 400 ) );
		}

		$name    = sanitize_text_field( (string) ( $body['name'] ?? '' ) );
		$phone   = sanitize_text_field( (string) ( $body['phone'] ?? '' ) );
		$email   = sanitize_email( (string) ( $body['email'] ?? '' ) );
		$subject = sanitize_text_field( (string) ( $body['subject'] ?? 'پیام تماس با ما' ) );
		$message = sanitize_textarea_field( (string) ( $body['message'] ?? '' ) );

		if ( mb_strlen( $name ) < 2 || mb_strlen( $phone ) < 8 || mb_strlen( $message ) < 10 ) {
			return new WP_Error( 'kk_validation', 'نام، شماره تماس و متن پیام را کامل وارد کنید.', array( 'status' => 422 ) );
		}

		$post_id = wp_insert_post(
			array(
				'post_type'    => 'kk_contact_msg',
				'post_status'  => 'publish',
				'post_title'   => $subject,
				'post_content' => $message,
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return $post_id;
		}

		update_post_meta( $post_id, '_kk_sender_name', $name );
		update_post_meta( $post_id, '_kk_sender_phone', $phone );
		update_post_meta( $post_id, '_kk_sender_email', $email );
		update_post_meta( $post_id, '_kk_status', 'new' );

		return new WP_REST_Response(
			array(
				'ok' => true,
				'id' => 'wp-msg-' . $post_id,
			),
			201
		);
	}

	/**
	 * Append a direct manager message log to an appointment.
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle_send_appointment_message( WP_REST_Request $request ) {
		$appt_id = sanitize_text_field( (string) $request->get_param( 'id' ) );
		$message = sanitize_textarea_field( (string) $request->get_param( 'message' ) );
		if ( empty( $appt_id ) || mb_strlen( trim( $message ) ) < 2 ) {
			return new WP_Error( 'kk_invalid_message', 'متن پیام معتبر نیست.', array( 'status' => 400 ) );
		}

		$is_manager = KK_Security::can_access_manager_or_admin( $request );
		$msg_type   = $is_manager ? 'manager_message' : 'customer_message';
		$recipient  = $is_manager ? 'customer' : 'manager';

		$logs   = get_option( 'kk_notification_logs', array() );
		$logs   = is_array( $logs ) ? $logs : array();
		$record = array(
			'id'            => ( $is_manager ? 'msg-' : 'cmsg-' ) . wp_generate_uuid4(),
			'appointmentId' => $appt_id,
			'channel'       => 'system',
			'type'          => $msg_type,
			'recipientRole' => $recipient,
			'isRead'        => false,
			'message'       => trim( $message ),
			'createdAt'     => gmdate( 'c' ),
		);
		array_unshift( $logs, $record );
		update_option( 'kk_notification_logs', array_slice( $logs, 0, 500 ), false );

		return new WP_REST_Response(
			array(
				'ok'   => true,
				'item' => $record,
			),
			201
		);
	}

	/**
	 * Mark in-app booking alerts as read for the authenticated role/scope.
	 *
	 * @param WP_REST_Request $request
	 * @return WP_REST_Response
	 */
	public static function handle_mark_notifications_read( WP_REST_Request $request ) {
		$role    = sanitize_text_field( (string) $request->get_param( 'role' ) );
		$appt_id = sanitize_text_field( (string) $request->get_param( 'appointmentId' ) );
		$notif_id = sanitize_text_field( (string) $request->get_param( 'notificationId' ) );
		$tenant  = sanitize_text_field( (string) $request->get_param( 'tenantId' ) );
		$logs    = get_option( 'kk_notification_logs', array() );
		$logs    = is_array( $logs ) ? $logs : array();
		$updated = 0;

		foreach ( $logs as $idx => $entry ) {
			if ( ! is_array( $entry ) || ! empty( $entry['isRead'] ) ) {
				continue;
			}
			if ( $role && ( $entry['recipientRole'] ?? '' ) !== $role ) {
				continue;
			}
			if ( $notif_id && ( $entry['id'] ?? '' ) !== $notif_id ) { continue; }
			if ( $appt_id && ( $entry['appointmentId'] ?? '' ) !== $appt_id ) {
				continue;
			}
			if ( $tenant && ( $entry['tenantId'] ?? '' ) !== $tenant ) {
				continue;
			}
			$logs[ $idx ]['isRead'] = true;
			++$updated;
		}

		if ( $updated > 0 ) { update_option( 'kk_notification_logs', $logs, false ); }
		return rest_ensure_response( array( 'ok' => true, 'updated' => $updated ) );
	}

	/**
	 * Recursively sanitize scalar strings/booleans/ints inside JSON payloads.
	 *
	 * @param mixed $data
	 * @return mixed
	 */
	private static function sanitize_recursive_text( $data ) {
		if ( is_array( $data ) ) {
			$out = array();
			foreach ( $data as $k => $v ) {
				$clean_key         = is_int( $k ) ? $k : sanitize_text_field( (string) $k );
				$out[ $clean_key ] = self::sanitize_recursive_text( $v );
			}
			return $out;
		}
		if ( is_bool( $data ) || is_int( $data ) || is_float( $data ) || is_null( $data ) ) {
			return $data;
		}
		$str = (string) $data;
		if ( false !== strpos( $str, "\n" ) ) {
			return sanitize_textarea_field( $str );
		}
		return sanitize_text_field( $str );
	}
}
