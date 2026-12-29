<?php
/**
 * Security, Sanitization, CORS, and Access Control helpers for KeyKhalie Core.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Security {

	public static function init(): void {
		add_filter( 'rest_pre_serve_request', array( __CLASS__, 'apply_cors_headers' ), 10, 4 );
	}

	/**
	 * Resolve configured allowed frontend origins (supports keykhalie.ir and *.keykhalie.ir).
	 */
	public static function get_allowed_origin(): string {
		$origin = isset( $_SERVER['HTTP_ORIGIN'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
		if ( '' === $origin ) {
			return '';
		}

		$parsed = wp_parse_url( $origin );
		if ( ! is_array( $parsed ) || empty( $parsed['scheme'] ) || empty( $parsed['host'] ) ) {
			return '';
		}

		$scheme = strtolower( (string) $parsed['scheme'] );
		$host   = strtolower( (string) $parsed['host'] );

		// Allow configured primary frontend URL from wp-config or option.
		$configured_frontend = defined( 'KK_FRONTEND_URL' )
			? (string) KK_FRONTEND_URL
			: (string) get_option( 'kk_frontend_url', 'https://keykhalie.ir' );

		$cfg_parsed = wp_parse_url( $configured_frontend );
		$cfg_host   = is_array( $cfg_parsed ) && ! empty( $cfg_parsed['host'] )
			? strtolower( (string) $cfg_parsed['host'] )
			: 'keykhalie.ir';

		// Allow localhost in explicit WP_DEBUG local dev only.
		if ( defined( 'WP_DEBUG' ) && WP_DEBUG && in_array( $host, array( 'localhost', '127.0.0.1' ), true ) ) {
			return $origin;
		}

		if ( 'https' !== $scheme ) {
			return '';
		}

		if ( $host === $cfg_host || $host === 'www.' . $cfg_host ) {
			return $origin;
		}

		// Allow valid tenant subdomain: <slug>.keykhalie.ir (single-level subdomain only).
		$suffix = '.' . $cfg_host;
		if ( strlen( $host ) > strlen( $suffix ) && substr( $host, -strlen( $suffix ) ) === $suffix ) {
			$sub = substr( $host, 0, -strlen( $suffix ) );
			if ( preg_match( '/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/', $sub ) ) {
				return $origin;
			}
		}

		return '';
	}

	/**
	 * Apply strict Origin-checked CORS headers (never wildcard `*` on authenticated endpoints).
	 */
	public static function apply_cors_headers( $served, $result, $request, $server ) {
		if ( ! $request instanceof WP_REST_Request ) {
			return $served;
		}

		$route = $request->get_route();
		if ( 0 !== strpos( $route, '/kk/v1' ) ) {
			return $served;
		}

		$allowed_origin = self::get_allowed_origin();
		if ( '' !== $allowed_origin ) {
			header( 'Access-Control-Allow-Origin: ' . $allowed_origin );
			header( 'Vary: Origin' );
			header( 'Access-Control-Allow-Credentials: true' );
			header( 'Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE, OPTIONS' );
			header( 'Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce, X-KK-Internal-Secret, X-KK-Actor-Id, X-KK-Actor-Role' );
		}

		return $served;
	}

	/**
	 * Validate image URLs strictly (mirrors frontend SafeImage::isSafeImageSrc).
	 * Blocks javascript:, data:text/html, image/svg+xml, and insecure http:// in production.
	 */
	public static function is_safe_image_src( string $src ): bool {
		$trimmed = trim( $src );
		if ( '' === $trimmed ) {
			return false;
		}
		if ( 0 === strpos( $trimmed, '/' ) ) {
			return false === strpos( $trimmed, '//' );
		}
		if ( 1 === preg_match( '#^https://#i', $trimmed ) ) {
			$path = (string) wp_parse_url( $trimmed, PHP_URL_PATH );
			$ext  = strtolower( pathinfo( $path, PATHINFO_EXTENSION ) );
			return 'svg' !== $ext && 'svgz' !== $ext && 'html' !== $ext && 'htm' !== $ext;
		}
		if ( 1 === preg_match( '#^data:image/(png|jpeg|jpg|webp|gif);base64,#i', $trimmed ) ) {
			return strlen( $trimmed ) <= 2 * 1024 * 1024;
		}
		return false;
	}

	public static function sanitize_safe_image_src( string $src, string $fallback = '' ): string {
		$trimmed = trim( $src );
		if ( self::is_safe_image_src( $trimmed ) ) {
			if ( 0 === strpos( $trimmed, 'data:image/' ) || 0 === strpos( $trimmed, '/' ) ) {
				return $trimmed;
			}
			return esc_url_raw( $trimmed );
		}
		return $fallback;
	}

	/**
	 * Validate external/contact link href cleanly (https, http, tel, mailto, or #anchor).
	 */
	public static function sanitize_link_href( string $href ): string {
		$trimmed = trim( $href );
		if ( '' === $trimmed ) {
			return '#';
		}
		if ( 0 === strpos( $trimmed, '#' ) || 0 === strpos( $trimmed, '/' ) ) {
			return sanitize_text_field( $trimmed );
		}
		if ( preg_match( '/^(https?:|mailto:|tel:)/i', $trimmed ) ) {
			return esc_url_raw( $trimmed );
		}
		return '#';
	}

	/**
	 * CSPRNG uppercase unambiguous tracking / ticket code generator.
	 */
	public static function generate_code( string $prefix = 'KK-', int $length = 5 ): string {
		$alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
		$max      = strlen( $alphabet ) - 1;
		$code     = '';
		for ( $i = 0; $i < $length; $i++ ) {
			$code .= $alphabet[ random_int( 0, $max ) ];
		}
		return $prefix . $code;
	}

	/**
	 * Verify server-to-server Next.js proxy shared secret in constant time.
	 * Secret MUST live in wp-config.php (`KK_INTERNAL_API_SECRET`) or environment variable, never hardcoded.
	 */
	public static function has_valid_internal_secret( WP_REST_Request $request ): bool {
		$expected = '';
		if ( defined( 'KK_INTERNAL_API_SECRET' ) && is_string( KK_INTERNAL_API_SECRET ) ) {
			$expected = trim( KK_INTERNAL_API_SECRET );
		} else {
			$env_val = getenv( 'KK_INTERNAL_API_SECRET' );
			if ( is_string( $env_val ) ) {
				$expected = trim( $env_val );
			}
		}

		if ( '' === $expected || strlen( $expected ) < 24 ) {
			return false;
		}

		$provided = (string) $request->get_header( 'X-KK-Internal-Secret' );
		if ( '' === $provided ) {
			return false;
		}

		return hash_equals( $expected, trim( $provided ) );
	}

	/**
	 * Resolve real client IP, trusting X-KK-Client-IP only when accompanied by a valid internal BFF secret.
	 */
	public static function get_client_ip( ?WP_REST_Request $request = null ): string {
		if ( $request instanceof WP_REST_Request && self::has_valid_internal_secret( $request ) ) {
			$forwarded = trim( (string) $request->get_header( 'X-KK-Client-IP' ) );
			if ( '' !== $forwarded && filter_var( $forwarded, FILTER_VALIDATE_IP ) ) {
				return $forwarded;
			}
		}
		$remote = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		return filter_var( $remote, FILTER_VALIDATE_IP ) ? $remote : 'unknown';
	}

	/**
	 * Simple transient-backed rate limiter returning true if allowed, false if limit exceeded.
	 */
	public static function check_rate_limit( string $bucket, string $identifier, int $max_attempts, int $window_seconds ): bool {
		$key      = 'kk_rl_' . md5( $bucket . '|' . strtolower( $identifier ) );
		$attempts = (int) get_transient( $key );
		if ( $attempts >= $max_attempts ) {
			return false;
		}
		set_transient( $key, $attempts + 1, $window_seconds );
		return true;
	}

	/**
	 * Permission callback: WordPress Admin OR verified Next.js server-side proxy acting as admin.
	 */
	public static function can_manage_platform( WP_REST_Request $request ): bool {
		if ( current_user_can( 'manage_options' ) ) {
			return true;
		}
		if ( self::has_valid_internal_secret( $request ) ) {
			$actor_role = sanitize_key( (string) $request->get_header( 'X-KK-Actor-Role' ) );
			return 'admin' === $actor_role;
		}
		return false;
	}

	/**
	 * Resolve verified actor context from WP logged-in user OR trusted Next.js proxy headers.
	 *
	 * @return array{authenticated: bool, user_id: string, role: string}
	 */
	public static function get_actor_context( WP_REST_Request $request ): array {
		if ( is_user_logged_in() ) {
			$wp_user = wp_get_current_user();
			$role    = 'customer';
			if ( current_user_can( 'manage_options' ) ) {
				$role = 'admin';
			} elseif ( in_array( 'kk_manager', (array) $wp_user->roles, true ) || current_user_can( 'edit_posts' ) ) {
				$role = 'manager';
			}
			return array(
				'authenticated' => true,
				'user_id'       => 'wp-' . (string) $wp_user->ID,
				'role'          => $role,
			);
		}

		if ( self::has_valid_internal_secret( $request ) ) {
			$actor_id   = sanitize_text_field( (string) $request->get_header( 'X-KK-Actor-Id' ) );
			$actor_role = sanitize_key( (string) $request->get_header( 'X-KK-Actor-Role' ) );
			if ( '' !== $actor_id && in_array( $actor_role, array( 'customer', 'manager', 'admin' ), true ) ) {
				return array(
					'authenticated' => true,
					'user_id'       => $actor_id,
					'role'          => $actor_role,
				);
			}
		}

		return array(
			'authenticated' => false,
			'user_id'       => '',
			'role'          => '',
		);
	}

	/**
	 * Permission callback: Authenticated manager/admin (ownership enforced per-resource inside handler).
	 */
	public static function can_access_manager_or_admin( WP_REST_Request $request ): bool {
		$actor = self::get_actor_context( $request );
		return $actor['authenticated'] && in_array( $actor['role'], array( 'manager', 'admin' ), true );
	}

	/**
	 * Permission callback: Any authenticated actor (customer, manager, or admin).
	 */
	public static function can_access_authenticated( WP_REST_Request $request ): bool {
		$actor = self::get_actor_context( $request );
		return $actor['authenticated'];
	}

	/**
	 * Resolve actor's effective role on a specific tenant post (`admin | owner | manager | staff | null`).
	 * Supports direct ownership, kk_tenant_memberships table, and approved parent-branch owner inheritance.
	 */
	public static function get_actor_tenant_role( array $actor, int $tenant_post_id ): ?string {
		if ( ! $actor['authenticated'] || $tenant_post_id <= 0 ) {
			return null;
		}
		if ( 'admin' === $actor['role'] ) {
			return 'admin';
		}

		$owner_id = (string) get_post_meta( $tenant_post_id, '_kk_owner_user_id', true );
		$wp_post  = get_post( $tenant_post_id );

		if ( '' !== $owner_id && $owner_id === $actor['user_id'] ) {
			return 'owner';
		}

		if ( $wp_post instanceof WP_Post && 0 === strpos( $actor['user_id'], 'wp-' ) ) {
			$wp_uid = absint( substr( $actor['user_id'], 3 ) );
			if ( $wp_uid > 0 && (int) $wp_post->post_author === $wp_uid ) {
				return 'owner';
			}
		}

		global $wpdb;
		$tenant_id = 'wp-tenant-' . $tenant_post_id;
		$tbl       = $wpdb->prefix . 'kk_tenant_memberships';
		$mem_role  = $wpdb->get_var(
			$wpdb->prepare(
				"SELECT role FROM {$tbl} WHERE tenant_id IN (%s, %s) AND user_id = %s LIMIT 1",
				$tenant_id,
				(string) $tenant_post_id,
				$actor['user_id']
			)
		);
		if ( is_string( $mem_role ) && '' !== $mem_role ) {
			$clean_role = sanitize_key( $mem_role );
			if ( in_array( $clean_role, array( 'owner', 'manager', 'staff' ), true ) ) {
				return $clean_role;
			}
		}

		// Multi-branch parent brand owner inheritance on approved child branches.
		$parent_raw  = trim( (string) get_post_meta( $tenant_post_id, '_kk_parent_tenant_id', true ) );
		$link_status = sanitize_key( (string) get_post_meta( $tenant_post_id, '_kk_branch_link_status', true ) );
		if ( '' !== $parent_raw && ! in_array( $link_status, array( 'pending', 'rejected' ), true ) && class_exists( 'KK_Booking_Engine' ) ) {
			$parent_post_id = KK_Booking_Engine::resolve_tenant_post_id( $parent_raw );
			if ( $parent_post_id > 0 && $parent_post_id !== $tenant_post_id ) {
				$parent_role = self::get_actor_tenant_role( $actor, $parent_post_id );
				if ( 'owner' === $parent_role ) {
					return 'owner';
				}
			}
		}

		return null;
	}

	/**
	 * Verify ownership/membership of a tenant post.
	 */
	public static function actor_owns_tenant( array $actor, int $tenant_post_id ): bool {
		if ( ! $actor['authenticated'] ) {
			return false;
		}
		if ( 'admin' === $actor['role'] ) {
			return true;
		}
		return null !== self::get_actor_tenant_role( $actor, $tenant_post_id );
	}

	/**
	 * Append an immutable non-PII audit log entry.
	 */
	public static function write_audit_log( array $actor, string $action, string $target_type, string $target_id, string $summary = '' ): void {
		global $wpdb;
		$wpdb->insert(
			$wpdb->prefix . 'kk_audit_logs',
			array(
				'actor_user_id' => sanitize_text_field( (string) ( $actor['user_id'] ?? 'system' ) ),
				'actor_role'    => sanitize_key( (string) ( $actor['role'] ?? 'guest' ) ),
				'action'        => sanitize_key( $action ),
				'target_type'   => sanitize_key( $target_type ),
				'target_id'     => sanitize_text_field( $target_id ),
				'summary'       => sanitize_text_field( $summary ),
				'created_at'    => current_time( 'mysql', true ),
			),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
		);
	}

	/**
	 * Strip tags safely into plain text paragraphs (no raw HTML injection).
	 *
	 * @return string[]
	 */
	public static function html_to_plain_paragraphs( string $html ): array {
		$normalized = str_ireplace( array( '</p>', '<br>', '<br/>', '<br />', '</li>', '</h2>', '</h3>' ), "\n", $html );
		$stripped   = wp_strip_all_tags( $normalized );
		$decoded    = html_entity_decode( $stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		$lines      = preg_split( '/\r\n|\r|\n/', $decoded );
		if ( ! is_array( $lines ) ) {
			return array();
		}
		$out = array();
		foreach ( $lines as $line ) {
			$clean = trim( preg_replace( '/\s+/u', ' ', $line ) );
			if ( '' !== $clean ) {
				$out[] = $clean;
			}
		}
		return $out;
	}
}
