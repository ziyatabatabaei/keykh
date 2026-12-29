<?php
/**
 * Plugin Name:       KeyKhalie Core (کی خالیه)
 * Plugin URI:        https://keykhalie.ir
 * Description:       هسته کامل مدیریت و REST API پلتفرم نوبت‌دهی و ویترین محلی «کی خالیه» برای اتصال به فرانت‌اند Next.js. شامل همگام‌سازی خودکار نوشته‌ها، برگه‌ها، فهرست‌ها، تنظیمات ظاهری، امکانات مدیران، نوبت‌ها و تیکت‌ها.
 * Version:           1.1.0
 * Requires at least: 6.4
 * Requires PHP:      8.1
 * Author:            KeyKhalie Team
 * Text Domain:       keykhalie-core
 * License:           GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'KK_CORE_VERSION', '1.1.0' );
define( 'KK_CORE_DIR', plugin_dir_path( __FILE__ ) );
define( 'KK_CORE_URL', plugin_dir_url( __FILE__ ) );

require_once KK_CORE_DIR . 'includes/class-kk-migrations.php';
require_once KK_CORE_DIR . 'includes/class-kk-security.php';
require_once KK_CORE_DIR . 'includes/class-kk-cpts.php';
require_once KK_CORE_DIR . 'includes/class-kk-wp-sync.php';
require_once KK_CORE_DIR . 'includes/class-kk-booking-engine.php';
require_once KK_CORE_DIR . 'includes/class-kk-auth.php';
require_once KK_CORE_DIR . 'includes/class-kk-rest-api.php';
require_once KK_CORE_DIR . 'includes/class-kk-branch-api.php';
require_once KK_CORE_DIR . 'includes/class-kk-growth-api.php';
require_once KK_CORE_DIR . 'includes/class-kk-admin-page.php';

/**
 * Bootstrap plugin modules.
 */
function kk_core_init(): void {
	KK_Migrations::maybe_migrate();
	KK_Security::init();
	KK_CPTs::init();
	KK_WP_Sync::init();
	KK_Auth::init();
	KK_REST_API::init();
	KK_Branch_API::init();
	KK_Growth_API::init();

	if ( is_admin() ) {
		KK_Admin_Page::init();
	}
}
add_action( 'plugins_loaded', 'kk_core_init' );

/**
 * Activation hook: run schema migrations, register CPTs/roles, seed defaults, flush rewrite rules.
 */
function kk_core_activate(): void {
	KK_Migrations::migrate();
	KK_Auth::register_roles();
	KK_CPTs::register_post_types();
	KK_WP_Sync::ensure_default_options();
	flush_rewrite_rules();
}
register_activation_hook( __FILE__, 'kk_core_activate' );

/**
 * Deactivation hook: flush rewrite rules cleanly.
 */
function kk_core_deactivate(): void {
	flush_rewrite_rules();
}
register_deactivation_hook( __FILE__, 'kk_core_deactivate' );
