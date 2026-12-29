<?php
/**
 * Database schema & versioned migrations for KeyKhalie Core custom MySQL tables.
 * Uses WordPress dbDelta with explicit indexes for multi-tenant isolation & lock-safe booking.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Migrations {

	const DB_VERSION        = '1.2.0';
	const OPT_DB_VERSION    = 'kk_db_version';

	public static function maybe_migrate(): void {
		$installed = (string) get_option( self::OPT_DB_VERSION, '0.0.0' );
		if ( version_compare( $installed, self::DB_VERSION, '<' ) ) {
			self::migrate();
		}
	}

	public static function migrate(): void {
		global $wpdb;

		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset_collate  = $wpdb->get_charset_collate();
		$tbl_resources    = $wpdb->prefix . 'kk_resources';
		$tbl_bookings     = $wpdb->prefix . 'kk_bookings';
		$tbl_memberships  = $wpdb->prefix . 'kk_tenant_memberships';
		$tbl_audit_logs   = $wpdb->prefix . 'kk_audit_logs';

		$sql_resources = "CREATE TABLE {$tbl_resources} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			tenant_id varchar(64) NOT NULL,
			name varchar(191) NOT NULL,
			kind varchar(32) NOT NULL DEFAULT 'staff',
			capacity int(11) NOT NULL DEFAULT 1,
			specialty varchar(191) NULL,
			is_active tinyint(1) NOT NULL DEFAULT 1,
			created_at datetime NOT NULL,
			PRIMARY KEY  (id),
			KEY idx_tenant_active (tenant_id, is_active)
		) {$charset_collate};";

		$sql_bookings = "CREATE TABLE {$tbl_bookings} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			post_id bigint(20) unsigned NOT NULL DEFAULT 0,
			tracking_code varchar(32) NOT NULL,
			tenant_id varchar(64) NOT NULL,
			service_id varchar(64) NOT NULL,
			service_name varchar(191) NOT NULL,
			resource_id varchar(64) NULL,
			resource_name varchar(191) NULL,
			customer_id varchar(64) NOT NULL,
			customer_name varchar(191) NOT NULL,
			customer_phone varchar(32) NOT NULL,
			booking_date char(10) NOT NULL,
			start_time char(5) NOT NULL,
			end_time char(5) NOT NULL,
			duration_minutes int(11) NOT NULL DEFAULT 30,
			price bigint(20) NOT NULL DEFAULT 0,
			status varchar(32) NOT NULL DEFAULT 'confirmed',
			payment_status varchar(32) NOT NULL DEFAULT 'not_required',
			note text NULL,
			created_at datetime NOT NULL,
			updated_at datetime NOT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY uniq_tracking_code (tracking_code),
			KEY idx_tenant_date_status (tenant_id, booking_date, status),
			KEY idx_resource_date (resource_id, booking_date),
			KEY idx_customer (customer_id)
		) {$charset_collate};";

		$sql_memberships = "CREATE TABLE {$tbl_memberships} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			tenant_id varchar(64) NOT NULL,
			user_id varchar(64) NOT NULL,
			role varchar(32) NOT NULL DEFAULT 'owner',
			role_id varchar(64) NULL,
			permissions_json longtext NULL,
			branch_label varchar(120) NULL,
			created_at datetime NOT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY uniq_tenant_user (tenant_id, user_id),
			KEY idx_user (user_id)
		) {$charset_collate};";

		$sql_audit_logs = "CREATE TABLE {$tbl_audit_logs} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			actor_user_id varchar(64) NOT NULL,
			actor_role varchar(32) NOT NULL,
			action varchar(64) NOT NULL,
			target_type varchar(64) NOT NULL,
			target_id varchar(64) NOT NULL,
			summary text NULL,
			created_at datetime NOT NULL,
			PRIMARY KEY  (id),
			KEY idx_target (target_type, target_id),
			KEY idx_actor (actor_user_id)
		) {$charset_collate};";

		dbDelta( $sql_resources );
		dbDelta( $sql_bookings );
		dbDelta( $sql_memberships );
		dbDelta( $sql_audit_logs );

		update_option( self::OPT_DB_VERSION, self::DB_VERSION, false );
	}
}
