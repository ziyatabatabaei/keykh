<?php
/**
 * Synchronizes WordPress Posts, Pages, Menus, Options, and CPTs into the exact
 * JSON schema expected by KeyKhalie frontend (src/types/contracts.ts).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_WP_Sync {

	const OPT_SITE_CONFIG     = 'kk_site_config_json';
	const OPT_FEATURE_CATALOG = 'kk_feature_catalog_json';
	const OPT_PLANS           = 'kk_plans_json';
	const OPT_CATEGORIES       = 'kk_categories_json';
	const OPT_NAV_MENU         = 'kk_nav_menu_json';
	const OPT_ARTICLE_COMMENTS = 'kk_article_comments_json';

	public static function init(): void {
		// Hook kept lightweight; options seeded on activation or first read.
	}

	/**
	 * Seed baseline modular JSON options once on activation if missing.
	 */
	public static function ensure_default_options(): void {
		if ( false === get_option( self::OPT_FEATURE_CATALOG, false ) ) {
			update_option( self::OPT_FEATURE_CATALOG, wp_json_encode( self::default_feature_catalog(), JSON_UNESCAPED_UNICODE ), false );
		}
		if ( false === get_option( self::OPT_PLANS, false ) ) {
			update_option( self::OPT_PLANS, wp_json_encode( self::default_plans(), JSON_UNESCAPED_UNICODE ), false );
		}
		if ( false === get_option( self::OPT_CATEGORIES, false ) ) {
			update_option( self::OPT_CATEGORIES, wp_json_encode( self::default_categories(), JSON_UNESCAPED_UNICODE ), false );
		}
		if ( false === get_option( self::OPT_NAV_MENU, false ) ) {
			update_option( self::OPT_NAV_MENU, wp_json_encode( self::default_nav_menu(), JSON_UNESCAPED_UNICODE ), false );
		}
		if ( false === get_option( self::OPT_SITE_CONFIG, false ) ) {
			update_option( self::OPT_SITE_CONFIG, wp_json_encode( self::default_site_config(), JSON_UNESCAPED_UNICODE ), false );
		}
	}

	/**
	 * Decode a JSON option safely with fallback.
	 *
	 * @param mixed $fallback
	 * @return mixed
	 */
	public static function get_json_option( string $option_name, $fallback ) {
		$raw = get_option( $option_name, '' );
		if ( is_array( $raw ) ) {
			return $raw;
		}
		if ( is_string( $raw ) && '' !== trim( $raw ) ) {
			$decoded = json_decode( $raw, true );
			if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded ) ) {
				return $decoded;
			}
		}
		return $fallback;
	}

	/**
	 * Save JSON option cleanly.
	 *
	 * @param mixed $data
	 */
	public static function save_json_option( string $option_name, $data ): bool {
		return update_option( $option_name, wp_json_encode( $data, JSON_UNESCAPED_UNICODE ), false );
	}

	/**
	 * Map published WordPress Posts ("نوشته‌ها") directly to GuideArticleRecord[].
	 * Uses post Featured Image if set; omits/empty otherwise so frontend uses DEFAULT_ARTICLE_IMAGE fallback.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_wp_articles(): array {
		$posts = get_posts(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'posts_per_page' => 24,
				'orderby'        => 'date',
				'order'          => 'DESC',
			)
		);

		$articles = array();
		foreach ( $posts as $post ) {
			$enabled_meta = get_post_meta( $post->ID, '_kk_article_enabled', true );
			$is_enabled   = '' === $enabled_meta || '1' === $enabled_meta;
			if ( ! $is_enabled ) {
				continue;
			}

			$cats       = get_the_category( $post->ID );
			$cat_names  = ! empty( $cats ) ? array_values( array_map( function ( $c ) { return sanitize_text_field( $c->name ); }, $cats ) ) : array( 'راهنمای کاربردی' );
			$cat_label  = $cat_names[0];
			$tags       = get_the_tags( $post->ID );
			$tag_names  = ( is_array( $tags ) && ! empty( $tags ) ) ? array_values( array_map( function ( $t ) { return sanitize_text_field( $t->name ); }, $tags ) ) : array();
			$read_time  = (string) get_post_meta( $post->ID, '_kk_read_time', true );
			$read_mins  = absint( get_post_meta( $post->ID, '_kk_read_minutes', true ) );
			if ( '' === trim( $read_time ) ) {
				$read_time = $read_mins > 0 ? $read_mins . ' دقیقه مطالعه' : '۳ دقیقه مطالعه';
			}

			$thumb_url  = get_the_post_thumbnail_url( $post->ID, 'large' );
			$safe_img   = is_string( $thumb_url ) ? KK_Security::sanitize_safe_image_src( $thumb_url, '' ) : '';

			$paragraphs = KK_Security::html_to_plain_paragraphs( (string) $post->post_content );
			$excerpt    = trim( wp_strip_all_tags( (string) $post->post_excerpt ) );
			if ( '' === $excerpt && ! empty( $paragraphs ) ) {
				$excerpt = wp_html_excerpt( $paragraphs[0], 140, '…' );
			}

			$author_name = sanitize_text_field( (string) get_the_author_meta( 'display_name', (int) $post->post_author ) );

			$record = array(
				'id'          => 'wp-post-' . $post->ID,
				'slug'        => sanitize_title( (string) $post->post_name ),
				'category'    => $cat_label,
				'categories'  => $cat_names,
				'tags'        => $tag_names,
				'authorName'  => '' !== $author_name ? $author_name : 'تحریریه کی خالیه',
				'publishedAt' => get_post_time( 'Y-m-d', true, $post ) ?: gmdate( 'Y-m-d' ),
				'readTime'    => sanitize_text_field( $read_time ),
				'title'       => sanitize_text_field( get_the_title( $post ) ),
				'excerpt'     => sanitize_text_field( $excerpt ),
				'paragraphs'  => ! empty( $paragraphs ) ? $paragraphs : array( sanitize_text_field( $excerpt ) ),
				'enabled'     => true,
			);
			if ( $read_mins > 0 ) {
				$record['readMinutes'] = $read_mins;
			}
			if ( '' !== $safe_img ) {
				$record['featuredImage'] = $safe_img;
			}

			$articles[] = $record;
		}

		return $articles;
	}

	/**
	 * Map published WordPress Pages ("برگه‌ها") directly to CustomPage[].
	 * Note: Built-in slugs ('about', 'contact', 'businesses', 'plans', 'register-business') map to dedicated views.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_wp_custom_pages(): array {
		$pages = get_posts(
			array(
				'post_type'      => 'page',
				'post_status'    => 'publish',
				'posts_per_page' => 50,
				'orderby'        => 'menu_order',
				'order'          => 'ASC',
			)
		);

		$built_in_slugs = array( 'home', 'about', 'contact', 'businesses', 'plans', 'register-business' );
		$out            = array();

		foreach ( $pages as $page ) {
			$slug = sanitize_title( $page->post_name );
			if ( '' === $slug || in_array( $slug, $built_in_slugs, true ) ) {
				continue;
			}

			$subtitle  = (string) get_post_meta( $page->ID, '_kk_subtitle', true );
			$meta_desc = (string) get_post_meta( $page->ID, '_kk_meta_description', true );
			$in_header = '1' === (string) get_post_meta( $page->ID, '_kk_show_in_header', true );

			$paragraphs = KK_Security::html_to_plain_paragraphs( (string) $page->post_content );
			$sections   = array();
			if ( empty( $paragraphs ) ) {
				$sections[] = array(
					'id'      => 'sec-' . $page->ID . '-1',
					'heading' => sanitize_text_field( get_the_title( $page ) ),
					'body'    => '',
				);
			} else {
				foreach ( $paragraphs as $idx => $p ) {
					$sections[] = array(
						'id'      => 'sec-' . $page->ID . '-' . ( $idx + 1 ),
						'heading' => 0 === $idx ? 'معرفی و توضیحات' : 'بخش ' . ( $idx + 1 ),
						'body'    => $p,
					);
				}
			}

			$out[] = array(
				'id'              => 'wp-page-' . $page->ID,
				'slug'            => $slug,
				'title'           => sanitize_text_field( get_the_title( $page ) ),
				'subtitle'        => sanitize_text_field( $subtitle ),
				'metaDescription' => sanitize_text_field( $meta_desc ?: ( $paragraphs[0] ?? get_the_title( $page ) ) ),
				'sections'        => $sections,
				'isPublished'     => true,
				'showInHeader'    => $in_header,
				'updatedAt'       => get_post_modified_time( 'c', true, $page ) ?: gmdate( 'c' ),
			);
		}

		return $out;
	}

	/**
	 * Map assigned WordPress Navigation Menu (`kk_primary_header`) if present, else fallback to stored JSON option.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_nav_menu(): array {
		$locations = get_nav_menu_locations();
		if ( ! empty( $locations['kk_primary_header'] ) ) {
			$menu_items = wp_get_nav_menu_items( (int) $locations['kk_primary_header'] );
			if ( is_array( $menu_items ) && ! empty( $menu_items ) ) {
				$parents  = array();
				$children = array();

				foreach ( $menu_items as $item ) {
					$mapped = self::map_wp_menu_item( $item );
					if ( 0 === (int) $item->menu_item_parent ) {
						$mapped['children'] = array();
						$parents[ (int) $item->ID ] = $mapped;
					} else {
						$children[ (int) $item->menu_item_parent ][] = $mapped;
					}
				}

				foreach ( $children as $parent_id => $subs ) {
					if ( isset( $parents[ $parent_id ] ) ) {
						$parents[ $parent_id ]['children'] = $subs;
					}
				}

				return array_values( $parents );
			}
		}

		return self::get_json_option( self::OPT_NAV_MENU, self::default_nav_menu() );
	}

	private static function map_wp_menu_item( WP_Post $item ): array {
		$url   = (string) $item->url;
		$path  = trim( (string) wp_parse_url( $url, PHP_URL_PATH ), '/' );
		$title = sanitize_text_field( (string) $item->title );

		$action_type = 'view';
		$target      = 'home';

		if ( 'page' === $item->object && (int) $item->object_id > 0 ) {
			$slug = sanitize_title( get_post_field( 'post_name', (int) $item->object_id ) );
			if ( in_array( $slug, array( 'about', 'contact', 'businesses', 'plans', 'register-business' ), true ) ) {
				$action_type = 'view';
				$target      = $slug;
			} elseif ( '' !== $slug ) {
				$action_type = 'custom_page';
				$target      = $slug;
			}
		} elseif ( preg_match( '#^businesses/([a-z0-9-]+)$#i', $path, $m ) ) {
			$action_type = 'category';
			$target      = 'cat-' . sanitize_title( $m[1] );
		} elseif ( preg_match( '#^business/([a-z0-9-]+)$#i', $path, $m ) ) {
			$action_type = 'tenant';
			$target      = sanitize_title( $m[1] );
		} elseif ( preg_match( '#^page/([a-z0-9-]+)$#i', $path, $m ) ) {
			$action_type = 'custom_page';
			$target      = sanitize_title( $m[1] );
		} elseif ( in_array( $path, array( 'about', 'contact', 'businesses', 'plans', 'register-business' ), true ) ) {
			$action_type = 'view';
			$target      = $path;
		}

		return array(
			'id'         => 'wp-nav-' . $item->ID,
			'label'      => $title,
			'actionType' => $action_type,
			'target'     => $target,
			'isVisible'  => true,
		);
	}

	/**
	 * Sanitize image URLs embedded inside SiteConfig visual payloads.
	 *
	 * @param array<string, mixed> $config
	 * @return array<string, mixed>
	 */
	public static function sanitize_site_config_payload( array $config ): array {
		if ( isset( $config['roadmap']['steps'] ) && is_array( $config['roadmap']['steps'] ) ) {
			foreach ( $config['roadmap']['steps'] as $i => $step ) {
				if ( is_array( $step ) && isset( $step['imageUrl'] ) ) {
					$config['roadmap']['steps'][ $i ]['imageUrl'] = KK_Security::sanitize_safe_image_src( (string) $step['imageUrl'], '' );
				}
			}
		}
		if ( isset( $config['featureTabs'] ) && is_array( $config['featureTabs'] ) ) {
			foreach ( $config['featureTabs'] as $i => $tab ) {
				if ( is_array( $tab ) && isset( $tab['imageUrl'] ) ) {
					$config['featureTabs'][ $i ]['imageUrl'] = KK_Security::sanitize_safe_image_src( (string) $tab['imageUrl'], '' );
				}
			}
		}
		if ( isset( $config['bookingBoard']['stories'] ) && is_array( $config['bookingBoard']['stories'] ) ) {
			foreach ( $config['bookingBoard']['stories'] as $i => $story ) {
				if ( is_array( $story ) && isset( $story['imageUrl'] ) ) {
					$config['bookingBoard']['stories'][ $i ]['imageUrl'] = KK_Security::sanitize_safe_image_src( (string) $story['imageUrl'], '/images/biz-barber.webp' );
				}
			}
		}
		if ( isset( $config['heroScenarios'] ) && is_array( $config['heroScenarios'] ) ) {
			foreach ( $config['heroScenarios'] as $i => $scenario ) {
				if ( is_array( $scenario ) && isset( $scenario['image'] ) ) {
					$config['heroScenarios'][ $i ]['image'] = KK_Security::sanitize_safe_image_src( (string) $scenario['image'], '/images/hero-studio.webp' );
				}
			}
		}
		if ( isset( $config['mediaSlots'] ) && is_array( $config['mediaSlots'] ) ) {
			foreach ( array( 'heroMobileBackdrop', 'plansBanner', 'contactStudio', 'registerVisual' ) as $slot_key ) {
				if ( isset( $config['mediaSlots'][ $slot_key ] ) ) {
					$config['mediaSlots'][ $slot_key ] = KK_Security::sanitize_safe_image_src( (string) $config['mediaSlots'][ $slot_key ], '' );
				}
			}
		}
		if ( isset( $config['roleDefinitions'] ) && is_array( $config['roleDefinitions'] ) ) {
			$config['roleDefinitions'] = self::sanitize_role_definitions( $config['roleDefinitions'], 'platform' );
		}
		return $config;
	}

	/**
	 * Merge SiteConfig arrays safely without numeric-index collisions and sanitize visual image fields.
	 *
	 * @param array<string, mixed> $base
	 * @param array<string, mixed> $incoming
	 * @return array<string, mixed>
	 */
	public static function apply_site_config_merge( array $base, array $incoming ): array {
		$merged = array_replace_recursive( $base, $incoming );

		// Replace list-based configs instead of recursive index merge so deleted items stay deleted.
		if ( isset( $incoming['mobileNav'] ) && is_array( $incoming['mobileNav'] ) ) {
			$merged['mobileNav'] = array_values( $incoming['mobileNav'] );
		}
		if ( isset( $incoming['mobileNavByRole'] ) && is_array( $incoming['mobileNavByRole'] ) ) {
			foreach ( array( 'guest', 'customer', 'manager', 'admin' ) as $role_key ) {
				if ( isset( $incoming['mobileNavByRole'][ $role_key ] ) && is_array( $incoming['mobileNavByRole'][ $role_key ] ) ) {
					$merged['mobileNavByRole'][ $role_key ] = array_values( $incoming['mobileNavByRole'][ $role_key ] );
				}
			}
		}
		if ( isset( $incoming['homeLayout'] ) && is_array( $incoming['homeLayout'] ) ) {
			$merged['homeLayout'] = array_values( $incoming['homeLayout'] );
		}
		if ( isset( $incoming['themePalette'] ) && is_array( $incoming['themePalette'] ) ) {
			$merged['themePalette'] = $incoming['themePalette'];
		}
		if ( isset( $incoming['panelMenus'] ) && is_array( $incoming['panelMenus'] ) ) {
			foreach ( array( 'manager', 'customer' ) as $panel_scope ) {
				if ( isset( $incoming['panelMenus'][ $panel_scope ] ) && is_array( $incoming['panelMenus'][ $panel_scope ] ) ) {
					$merged['panelMenus'][ $panel_scope ] = array(
						'groups' => isset( $incoming['panelMenus'][ $panel_scope ]['groups'] ) && is_array( $incoming['panelMenus'][ $panel_scope ]['groups'] )
							? array_values( $incoming['panelMenus'][ $panel_scope ]['groups'] )
							: array(),
						'items'  => isset( $incoming['panelMenus'][ $panel_scope ]['items'] ) && is_array( $incoming['panelMenus'][ $panel_scope ]['items'] )
							? array_values( $incoming['panelMenus'][ $panel_scope ]['items'] )
							: array(),
					);
				}
			}
		}
		if ( isset( $incoming['roadmap']['steps'] ) && is_array( $incoming['roadmap']['steps'] ) ) {
			$merged['roadmap']['steps'] = array_values( $incoming['roadmap']['steps'] );
		}
		if ( isset( $incoming['featureTabs'] ) && is_array( $incoming['featureTabs'] ) ) {
			$merged['featureTabs'] = array_values( $incoming['featureTabs'] );
		}
		if ( isset( $incoming['heroScenarios'] ) && is_array( $incoming['heroScenarios'] ) ) {
			$merged['heroScenarios'] = array_values( $incoming['heroScenarios'] );
		}
		if ( isset( $incoming['bookingBoard']['highlights'] ) && is_array( $incoming['bookingBoard']['highlights'] ) ) {
			$merged['bookingBoard']['highlights'] = array_values( $incoming['bookingBoard']['highlights'] );
		}
		if ( isset( $incoming['bookingBoard']['stories'] ) && is_array( $incoming['bookingBoard']['stories'] ) ) {
			$merged['bookingBoard']['stories'] = array_values( $incoming['bookingBoard']['stories'] );
		}
		if ( isset( $incoming['mediaSlots'] ) && is_array( $incoming['mediaSlots'] ) ) {
			$base_slots           = isset( $base['mediaSlots'] ) && is_array( $base['mediaSlots'] ) ? $base['mediaSlots'] : array();
			$merged['mediaSlots'] = array_merge( $base_slots, $incoming['mediaSlots'] );
		}
		if ( isset( $incoming['roleDefinitions'] ) && is_array( $incoming['roleDefinitions'] ) ) {
			$merged['roleDefinitions'] = array_values( $incoming['roleDefinitions'] );
		}

		return self::sanitize_site_config_payload( $merged );
	}

	/**
	 * Build complete SiteConfig merging WP Options + live WP Posts + live WP Pages.
	 *
	 * @return array<string, mixed>
	 */
	public static function get_merged_site_config(): array {
		$defaults = self::default_site_config();
		$stored   = self::get_json_option( self::OPT_SITE_CONFIG, $defaults );
		$merged   = self::apply_site_config_merge( $defaults, is_array( $stored ) ? $stored : array() );

		// Live WordPress Posts take priority when published; otherwise keep configured articles.
		$wp_articles = self::get_wp_articles();
		if ( ! empty( $wp_articles ) ) {
			$merged['articles'] = $wp_articles;
		}

		// Merge live WP Pages with configured customPages (avoiding slug duplicates).
		$wp_pages     = self::get_wp_custom_pages();
		$custom_pages = isset( $merged['customPages'] ) && is_array( $merged['customPages'] ) ? $merged['customPages'] : array();
		if ( ! empty( $wp_pages ) ) {
			$by_slug = array();
			foreach ( $custom_pages as $cp ) {
				if ( ! empty( $cp['slug'] ) ) {
					$by_slug[ $cp['slug'] ] = $cp;
				}
			}
			foreach ( $wp_pages as $wp_cp ) {
				$by_slug[ $wp_cp['slug'] ] = $wp_cp;
			}
			$merged['customPages'] = array_values( $by_slug );
		}

		return $merged;
	}

	/**
	 * Serialize a `kk_tenant` WP_Post into Tenant contract.
	 *
	 * @return array<string, mixed>
	 */
	public static function serialize_tenant( WP_Post $post ): array {
		$slug      = (string) get_post_meta( $post->ID, '_kk_slug', true ) ?: $post->post_name;
		$thumb_url = get_the_post_thumbnail_url( $post->ID, 'large' );
		$cover     = (string) get_post_meta( $post->ID, '_kk_cover_image', true );
		if ( '' === $cover && is_string( $thumb_url ) ) {
			$cover = $thumb_url;
		}

		$working_days      = json_decode( (string) get_post_meta( $post->ID, '_kk_working_days', true ), true );
		$visible_sections       = json_decode( (string) get_post_meta( $post->ID, '_kk_visible_sections', true ), true );
		$profile_section_order  = json_decode( (string) get_post_meta( $post->ID, '_kk_profile_section_order', true ), true );
		$custom_channels        = json_decode( (string) get_post_meta( $post->ID, '_kk_custom_channels', true ), true );
		$staff_members          = json_decode( (string) get_post_meta( $post->ID, '_kk_staff_members', true ), true );
		$holiday_dates     = json_decode( (string) get_post_meta( $post->ID, '_kk_holiday_dates', true ), true );
		$feature_overrides = json_decode( (string) get_post_meta( $post->ID, '_kk_feature_overrides', true ), true );
		$limit_overrides   = json_decode( (string) get_post_meta( $post->ID, '_kk_limit_overrides', true ), true );
		$role_defs_raw     = json_decode( (string) get_post_meta( $post->ID, '_kk_role_definitions', true ), true );

		$lat_raw = get_post_meta( $post->ID, '_kk_lat', true );
		$lng_raw = get_post_meta( $post->ID, '_kk_lng', true );

		$raw_plan_id = sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_plan_id', true ) ?: 'free' );
		$plan_id     = str_replace( 'plan-', '', $raw_plan_id );

		$biz_structure_raw = sanitize_key( (string) get_post_meta( $post->ID, '_kk_business_structure', true ) );
		$biz_structure     = 'multi_branch' === $biz_structure_raw ? 'multi_branch' : 'single';
		$parent_tid        = sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_parent_tenant_id', true ) );
		$branch_label      = sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_branch_label', true ) );
		$link_status       = sanitize_key( (string) get_post_meta( $post->ID, '_kk_branch_link_status', true ) );
		$is_primary_raw    = (string) get_post_meta( $post->ID, '_kk_is_primary_branch', true );
		$invite_code       = sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_branch_invite_code', true ) );
		$role_definitions  = is_array( $role_defs_raw ) ? self::sanitize_role_definitions( $role_defs_raw, 'brand' ) : array();

		return array(
			'id'                  => 'wp-tenant-' . $post->ID,
			'slug'                => sanitize_title( $slug ?: 'tenant-' . $post->ID ),
			'name'                => sanitize_text_field( $post->post_title ),
			'tagline'             => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_tagline', true ) ),
			'categoryId'          => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_category_id', true ) ?: 'cat-barber' ),
			'planId'              => $plan_id ?: 'free',
			'ownerUserId'         => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_owner_user_id', true ) ?: ( 'wp-' . $post->post_author ) ),
			'businessStructure'   => $biz_structure,
			'parentTenantId'      => '' !== $parent_tid ? $parent_tid : null,
			'branchLabel'         => '' !== $branch_label ? $branch_label : null,
			'branchLinkStatus'    => in_array( $link_status, array( 'approved', 'pending', 'rejected' ), true ) ? $link_status : null,
			'isPrimaryBranch'     => '' !== $is_primary_raw ? ( '1' === $is_primary_raw ) : null,
			'branchInviteCode'    => '' !== $invite_code ? $invite_code : null,
			'isVerifiedByAdmin'    => '1' === (string) get_post_meta( $post->ID, '_kk_is_verified_by_admin', true ),
			'allowInPersonPayment' => '1' === (string) get_post_meta( $post->ID, '_kk_allow_in_person_payment', true ),
			'bookingFlowOrder'     => 'resource_first' === sanitize_key( (string) get_post_meta( $post->ID, '_kk_booking_flow_order', true ) ) ? 'resource_first' : 'service_first',
			'roleDefinitions'      => $role_definitions,
			'province'            => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_province', true ) ?: 'تهران' ),
			'city'                => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_city', true ) ?: 'تهران' ),
			'neighborhood'        => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_neighborhood', true ) ),
			'address'             => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_address', true ) ),
			'lat'                 => is_numeric( $lat_raw ) ? (float) $lat_raw : null,
			'lng'                 => is_numeric( $lng_raw ) ? (float) $lng_raw : null,
			'phone'               => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_phone', true ) ),
			'instagram'           => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_instagram', true ) ),
			'description'         => sanitize_textarea_field( wp_strip_all_tags( $post->post_content ) ),
			'coverImage'          => KK_Security::sanitize_safe_image_src( $cover, '/images/biz-barber.webp' ),
			'logoText'            => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_logo_text', true ) ?: mb_substr( $post->post_title, 0, 2 ) ),
			'logoImage'           => KK_Security::sanitize_safe_image_src( (string) get_post_meta( $post->ID, '_kk_logo_image', true ), '' ) ?: null,
			'themePresetOverride' => sanitize_key( (string) get_post_meta( $post->ID, '_kk_theme_preset_override', true ) ) ?: null,
			'accentColor'         => sanitize_hex_color( (string) get_post_meta( $post->ID, '_kk_accent_color', true ) ) ?: null,
			'accentOverride'      => sanitize_hex_color( (string) get_post_meta( $post->ID, '_kk_accent_color', true ) ) ?: null,
			'heroBgColor'         => sanitize_hex_color( (string) get_post_meta( $post->ID, '_kk_hero_bg_color', true ) ) ?: null,
			'slotIntervalMinutes' => max( 10, absint( get_post_meta( $post->ID, '_kk_slot_interval', true ) ?: 30 ) ),
			'bufferMinutes'       => max( 0, absint( get_post_meta( $post->ID, '_kk_buffer_minutes', true ) ?: 0 ) ),
			'holidayDates'        => is_array( $holiday_dates ) ? array_values( array_map( 'sanitize_text_field', $holiday_dates ) ) : array(),
			'workingDays'         => is_array( $working_days ) ? $working_days : self::default_working_days(),
			'visibleSections'     => is_array( $visible_sections ) ? $visible_sections : array(
				'showDescription' => true,
				'showGallery'     => true,
				'showHours'       => true,
				'showContact'     => true,
			),
			'profileSectionOrder' => self::sanitize_profile_section_order( is_array( $profile_section_order ) ? $profile_section_order : array() ),
			'customChannels'      => self::sanitize_custom_channels( is_array( $custom_channels ) ? $custom_channels : array() ),
			'customDomain'        => sanitize_text_field( (string) get_post_meta( $post->ID, '_kk_custom_domain', true ) ) ?: null,
			'customDomainStatus'  => sanitize_key( (string) get_post_meta( $post->ID, '_kk_custom_domain_status', true ) ) ?: 'unconfigured',
			'staffMembers'        => is_array( $staff_members ) ? $staff_members : array(),
			'featureOverrides'    => is_array( $feature_overrides ) ? $feature_overrides : new stdClass(),
			'limitOverrides'      => is_array( $limit_overrides ) ? $limit_overrides : new stdClass(),
			'isActive'            => '0' !== (string) get_post_meta( $post->ID, '_kk_is_active', true ),
			'createdAt'           => get_post_time( 'c', true, $post ) ?: gmdate( 'c' ),
		);
	}

	/**
	 * Canonical allowlist of granular branch permission keys.
	 *
	 * @return array<int, string>
	 */
	public static function allowed_branch_permissions(): array {
		return array(
			'*',
			'tab:overview',
			'tab:appointments',
			'tab:customers',
			'tab:analytics',
			'tab:marketing',
			'tab:offers',
			'tab:spaces',
			'tab:services',
			'tab:hours',
			'tab:profile',
			'tab:gallery',
			'tab:contact',
			'tab:qr',
			'tab:branches',
			'tab:account',
			'tab:tickets',
			'action:manage_appointments',
			'action:edit_catalog',
			'action:manage_branches',
		);
	}

	/**
	 * Filter raw permission list against canonical allowlist.
	 *
	 * @param array<int, mixed> $raw
	 * @return array<int, string>
	 */
	public static function sanitize_branch_permissions( array $raw, bool $allow_wildcard = false ): array {
		$allowed = self::allowed_branch_permissions();
		$clean   = array();
		foreach ( array_slice( $raw, 0, 40 ) as $perm ) {
			$p = trim( (string) $perm );
			if ( '*' === $p && ! $allow_wildcard ) {
				continue;
			}
			if ( in_array( $p, $allowed, true ) && ! in_array( $p, $clean, true ) ) {
				$clean[] = $p;
			}
		}
		return $clean;
	}

	public static function sanitize_role_definitions( array $raw, string $default_scope = 'platform' ): array {
		$allowed_perms = self::allowed_branch_permissions();
		$allowed_base  = array( 'owner', 'manager', 'staff' );
		$scope         = 'brand' === $default_scope ? 'brand' : 'platform';
		$clean         = array();
		$seen_ids      = array();

		foreach ( array_slice( $raw, 0, 30 ) as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$id = preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $item['id'] ?? '' ) );
			if ( '' === $id || in_array( $id, $seen_ids, true ) ) {
				continue;
			}
			$name = mb_substr( sanitize_text_field( (string) ( $item['name'] ?? '' ) ), 0, 50 );
			if ( '' === $name ) {
				continue;
			}
			$seen_ids[] = $id;
			$base_role  = sanitize_key( (string) ( $item['baseRole'] ?? 'staff' ) );
			if ( ! in_array( $base_role, $allowed_base, true ) ) {
				$base_role = 'staff';
			}
			if ( 'owner' === $id ) {
				$base_role = 'owner';
			}

			$perms = array();
			if ( 'owner' === $id ) {
				$perms = array( '*' );
			} elseif ( isset( $item['permissions'] ) && is_array( $item['permissions'] ) ) {
				foreach ( $item['permissions'] as $perm ) {
					$p = trim( (string) $perm );
					if ( in_array( $p, $allowed_perms, true ) && ! in_array( $p, $perms, true ) ) {
						$perms[] = $p;
					}
				}
			}

			$item_scope = sanitize_key( (string) ( $item['scope'] ?? $scope ) );
			$clean[]    = array(
				'id'          => $id,
				'name'        => $name,
				'description' => mb_substr( sanitize_text_field( (string) ( $item['description'] ?? '' ) ), 0, 200 ),
				'baseRole'    => $base_role,
				'permissions' => $perms,
				'isSystem'    => ! empty( $item['isSystem'] ) || in_array( $id, array( 'owner', 'manager', 'staff' ), true ),
				'scope'       => in_array( $item_scope, array( 'platform', 'brand' ), true ) ? $item_scope : $scope,
			);
		}

		return $clean;
	}

	public static function sanitize_intake_fields( array $raw ): array {
		$clean = array();
		foreach ( array_slice( $raw, 0, 5 ) as $item ) {
			if ( ! is_array( $item ) ) { continue; }
			$label = mb_substr( sanitize_text_field( (string) ( $item['label'] ?? '' ) ), 0, 100 );
			if ( '' === $label ) { continue; }
			$id   = preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $item['id'] ?? '' ) ) ?: ( 'if-' . count( $clean ) );
			$type = in_array( (string) ( $item['type'] ?? 'text' ), array( 'text', 'textarea', 'select' ), true ) ? (string) $item['type'] : 'text';
			$row  = array( 'id' => substr( $id, 0, 48 ), 'label' => $label, 'type' => $type, 'required' => ! empty( $item['required'] ) );
			if ( 'select' === $type && isset( $item['options'] ) && is_array( $item['options'] ) ) {
				$opts = array_values( array_filter( array_map( fn( $o ) => mb_substr( sanitize_text_field( (string) $o ), 0, 60 ), array_slice( $item['options'], 0, 12 ) ) ) );
				if ( count( $opts ) >= 2 ) { $row['options'] = $opts; }
			}
			$pk = preg_replace( '/[^a-zA-Z0-9_]/', '_', (string) ( $item['passportKey'] ?? '' ) );
			if ( '' !== trim( $pk, '_' ) ) { $row['passportKey'] = substr( strtolower( $pk ), 0, 48 ); }
			$clean[] = $row;
		}
		return $clean;
	}

	public static function sanitize_payment_mode( $raw ): string {
		$mode = sanitize_key( (string) $raw );
		return in_array( $mode, array( 'inherit', 'enabled', 'disabled' ), true ) ? $mode : 'inherit';
	}

	public static function sanitize_service_overrides( $raw ): array {
		if ( ! is_array( $raw ) ) { return array(); }
		$clean = array();
		foreach ( array_slice( $raw, 0, 60, true ) as $sid => $entry ) {
			$cid = substr( sanitize_text_field( (string) $sid ), 0, 64 );
			if ( '' === $cid || ! is_array( $entry ) ) { continue; }
			$row = array();
			if ( isset( $entry['price'] ) && is_numeric( $entry['price'] ) ) { $row['price'] = max( 0, absint( $entry['price'] ) ); }
			if ( isset( $entry['durationMinutes'] ) && is_numeric( $entry['durationMinutes'] ) && absint( $entry['durationMinutes'] ) >= 15 ) { $row['durationMinutes'] = min( 720, absint( $entry['durationMinutes'] ) ); }
			if ( isset( $entry['depositPercent'] ) && is_numeric( $entry['depositPercent'] ) ) { $row['depositPercent'] = min( 100, absint( $entry['depositPercent'] ) ); }
			if ( isset( $entry['allowInPersonPayment'] ) ) { $row['allowInPersonPayment'] = self::sanitize_payment_mode( $entry['allowInPersonPayment'] ); }
			if ( ! empty( $row ) ) { $clean[ $cid ] = $row; }
		}
		return $clean;
	}

	public static function sanitize_gallery_images( string $primary_url, $raw_images ): array {
		$out = array();
		if ( is_array( $raw_images ) ) {
			foreach ( array_slice( $raw_images, 0, 20 ) as $img ) {
				$safe = KK_Security::sanitize_safe_image_src( (string) $img, '' );
				if ( '' !== $safe && ! in_array( $safe, $out, true ) ) { $out[] = $safe; }
			}
		}
		if ( '' !== $primary_url && ! in_array( $primary_url, $out, true ) ) { array_unshift( $out, $primary_url ); }
		return $out;
	}

	public static function sanitize_crm_ledger( array $raw ): array {
		$entries = array();
		$balance = 0;
		foreach ( array_slice( $raw, 0, 120 ) as $idx => $item ) {
			if ( ! is_array( $item ) ) { continue; }
			$type = (string) ( $item['type'] ?? '' );
			$amt  = min( 2000000000, max( 0, absint( $item['amount'] ?? 0 ) ) );
			if ( ! in_array( $type, array( 'debit', 'credit' ), true ) || $amt <= 0 ) { continue; }
			$balance  += ( 'credit' === $type ? $amt : -$amt );
			$entries[] = array(
				'id'        => preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $item['id'] ?? '' ) ) ?: ( 'led-' . $idx ),
				'type'      => $type,
				'amount'    => $amt,
				'note'      => mb_substr( sanitize_text_field( (string) ( $item['note'] ?? ( 'debit' === $type ? 'ثبت بدهی' : 'پرداخت / بستانکاری' ) ) ), 0, 180 ),
				'createdAt' => sanitize_text_field( (string) ( $item['createdAt'] ?? gmdate( 'c' ) ) ),
			);
		}
		return array( 'entries' => $entries, 'balance' => $balance );
	}

	/**
	 * Strictly sanitize and validate custom communication channels.
	 *
	 * @param array<int, mixed> $raw
	 * @return array<int, array<string, string>>
	 */
	public static function sanitize_custom_channels( array $raw ): array {
		$allowed = array( 'eitaa', 'rubika', 'whatsapp', 'telegram', 'instagram', 'custom' );
		$clean   = array();
		foreach ( array_slice( $raw, 0, 12 ) as $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}
			$url = esc_url_raw( trim( (string) ( $item['url'] ?? '' ) ), array( 'http', 'https' ) );
			if ( '' === $url ) {
				continue;
			}
			$platform = sanitize_key( (string) ( $item['platform'] ?? 'custom' ) );
			if ( ! in_array( $platform, $allowed, true ) ) {
				$platform = 'custom';
			}
			$label = mb_substr( sanitize_text_field( (string) ( $item['label'] ?? 'ارتباط آنلاین' ) ), 0, 40 );
			$id    = preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $item['id'] ?? '' ) );
			$clean[] = array(
				'id'       => $id ?: 'ch-' . ( count( $clean ) + 1 ),
				'platform' => $platform,
				'label'    => '' !== $label ? $label : 'ارتباط آنلاین',
				'url'      => $url,
			);
		}
		return $clean;
	}

	/**
	 * Strictly sanitize and complete profileSectionOrder against the allowlist.
	 *
	 * @param array<int, mixed> $raw
	 * @return array<int, string>
	 */
	public static function sanitize_profile_section_order( array $raw ): array {
		$defaults = array( 'services', 'gallery', 'hours', 'reviews' );
		$result   = array();
		foreach ( $raw as $item ) {
			if ( is_string( $item ) && in_array( $item, $defaults, true ) && ! in_array( $item, $result, true ) ) {
				$result[] = $item;
			}
		}
		foreach ( $defaults as $key ) {
			if ( ! in_array( $key, $result, true ) ) {
				$result[] = $key;
			}
		}
		return $result;
	}

	/**
	 * Build full public bootstrap payload (no PII / no passwords / no raw customer phones).
	 *
	 * @return array<string, mixed>
	 */
	public static function build_public_bootstrap(): array {
		self::ensure_default_options();

		$tenant_posts = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
			)
		);
		$tenants = array();
		foreach ( $tenant_posts as $tp ) {
			$t = self::serialize_tenant( $tp );
			if ( ! empty( $t['isActive'] ) ) {
				$tenants[] = $t;
			}
		}

		$service_posts = get_posts(
			array(
				'post_type'      => 'kk_service',
				'post_status'    => 'publish',
				'posts_per_page' => 300,
			)
		);
		$services = array();
		foreach ( $service_posts as $sp ) {
			$is_active = '0' !== (string) get_post_meta( $sp->ID, '_kk_is_active', true );
			if ( ! $is_active ) {
				continue;
			}
			$dur_note = sanitize_text_field( (string) get_post_meta( $sp->ID, '_kk_duration_note', true ) );
			$svc_item = array(
				'id'              => 'wp-service-' . $sp->ID,
				'tenantId'        => sanitize_text_field( (string) get_post_meta( $sp->ID, '_kk_tenant_id', true ) ),
				'name'            => sanitize_text_field( $sp->post_title ),
				'description'     => sanitize_textarea_field( wp_strip_all_tags( $sp->post_content ) ),
				'durationMinutes' => max( 5, absint( get_post_meta( $sp->ID, '_kk_duration_minutes', true ) ?: 30 ) ),
				'price'           => absint( get_post_meta( $sp->ID, '_kk_price', true ) ),
				'isActive'        => true,
			);
			if ( '' !== $dur_note ) {
				$svc_item['durationNote'] = $dur_note;
			}
			$dep_pct = min( 100, absint( get_post_meta( $sp->ID, '_kk_deposit_percent', true ) ) );
			$free_hr = min( 168, absint( get_post_meta( $sp->ID, '_kk_free_cancel_hours', true ) ) );
			$pen_pct = min( 100, absint( get_post_meta( $sp->ID, '_kk_no_show_penalty_percent', true ) ) );
			if ( $dep_pct > 0 ) {
				$svc_item['depositPercent'] = $dep_pct;
			}
			if ( $free_hr > 0 ) {
				$svc_item['freeCancelHours'] = $free_hr;
			}
			if ( $pen_pct > 0 ) {
				$svc_item['noShowPenaltyPercent'] = $pen_pct;
			}
			$svc_in_person = self::sanitize_payment_mode( get_post_meta( $sp->ID, '_kk_allow_in_person_payment', true ) );
			if ( 'inherit' !== $svc_in_person ) {
				$svc_item['allowInPersonPayment'] = $svc_in_person;
			}
			$intake_raw = json_decode( (string) get_post_meta( $sp->ID, '_kk_intake_fields', true ), true );
			if ( is_array( $intake_raw ) && ! empty( $intake_raw ) ) {
				$svc_item['intakeFields'] = self::sanitize_intake_fields( $intake_raw );
			}
			$services[] = $svc_item;
		}

		$gallery_posts = get_posts(
			array(
				'post_type'      => 'kk_gallery',
				'post_status'    => 'publish',
				'posts_per_page' => 300,
			)
		);
		$gallery = array();
		foreach ( $gallery_posts as $gp ) {
			if ( '0' === (string) get_post_meta( $gp->ID, '_kk_is_visible', true ) ) {
				continue;
			}
			$raw_img      = (string) get_post_meta( $gp->ID, '_kk_image_url', true ) ?: (string) get_the_post_thumbnail_url( $gp->ID, 'large' );
			$safe_img     = KK_Security::sanitize_safe_image_src( $raw_img, '/images/hero-studio.webp' );
			$g_type_raw   = sanitize_key( (string) get_post_meta( $gp->ID, '_kk_gallery_type', true ) );
			$gallery_type = in_array( $g_type_raw, array( 'portfolio', 'gallery' ), true ) ? $g_type_raw : 'gallery';
			$service_name = sanitize_text_field( (string) get_post_meta( $gp->ID, '_kk_service_name', true ) );
			$g_item       = array(
				'id'          => 'wp-gallery-' . $gp->ID,
				'tenantId'    => sanitize_text_field( (string) get_post_meta( $gp->ID, '_kk_tenant_id', true ) ),
				'title'       => sanitize_text_field( $gp->post_title ),
				'caption'     => sanitize_text_field( (string) get_post_meta( $gp->ID, '_kk_caption', true ) ),
				'imageUrl'    => $safe_img,
				'galleryType' => $gallery_type,
				'isVisible'   => true,
				'createdAt'   => get_post_time( 'c', true, $gp ) ?: gmdate( 'c' ),
			);
			if ( '' !== $service_name ) {
				$g_item['serviceName'] = $service_name;
			}
			$raw_imgs = json_decode( (string) get_post_meta( $gp->ID, '_kk_images', true ), true );
			if ( is_array( $raw_imgs ) && ! empty( $raw_imgs ) ) {
				$g_item['images'] = self::sanitize_gallery_images( $safe_img, $raw_imgs );
			}
			$gallery[] = $g_item;
		}

		$review_posts = get_posts(
			array(
				'post_type'      => 'kk_review',
				'post_status'    => 'publish',
				'posts_per_page' => 200,
			)
		);
		$reviews = array();
		foreach ( $review_posts as $rp ) {
			$reviews[] = array(
				'id'            => 'wp-review-' . $rp->ID,
				'tenantId'      => sanitize_text_field( (string) get_post_meta( $rp->ID, '_kk_tenant_id', true ) ),
				'appointmentId' => sanitize_text_field( (string) get_post_meta( $rp->ID, '_kk_appointment_id', true ) ),
				'customerId'    => sanitize_text_field( (string) get_post_meta( $rp->ID, '_kk_customer_id', true ) ),
				'customerName'  => sanitize_text_field( (string) get_post_meta( $rp->ID, '_kk_customer_name', true ) ?: 'مشتری کی خالیه' ),
				'rating'        => min( 5, max( 1, absint( get_post_meta( $rp->ID, '_kk_rating', true ) ?: 5 ) ) ),
				'comment'       => sanitize_textarea_field( wp_strip_all_tags( $rp->post_content ) ),
				'createdAt'     => get_post_time( 'c', true, $rp ) ?: gmdate( 'c' ),
			);
		}

		global $wpdb;
		$tbl_resources = $wpdb->prefix . 'kk_resources';
		$res_rows      = $wpdb->get_results(
			"SELECT id, tenant_id, name, kind, capacity, specialty, is_active FROM {$tbl_resources} WHERE is_active = 1 ORDER BY id ASC",
			ARRAY_A
		);
		$seating_meta  = get_option( 'kk_resource_seating_meta', array() );
		$seating_meta  = is_array( $seating_meta ) ? $seating_meta : array();
		$resources     = array();
		if ( is_array( $res_rows ) ) {
			foreach ( $res_rows as $r ) {
				$rid  = (int) $r['id'];
				$item = array(
					'id'        => 'res-' . $rid,
					'tenantId'  => sanitize_text_field( (string) $r['tenant_id'] ),
					'name'      => sanitize_text_field( (string) $r['name'] ),
					'kind'      => sanitize_key( (string) $r['kind'] ),
					'capacity'  => max( 1, (int) $r['capacity'] ),
					'specialty' => sanitize_text_field( (string) ( $r['specialty'] ?? '' ) ),
					'isActive'  => (bool) $r['is_active'],
				);
				if ( isset( $seating_meta[ $rid ] ) && is_array( $seating_meta[ $rid ] ) ) {
					$sm = $seating_meta[ $rid ];
					if ( isset( $sm['zone'] ) && in_array( (string) $sm['zone'], array( 'indoor', 'outdoor' ), true ) ) {
						$item['zone'] = (string) $sm['zone'];
					}
					if ( isset( $sm['seats'] ) && absint( $sm['seats'] ) > 0 ) {
						$item['seats'] = max( 1, min( 20, absint( $sm['seats'] ) ) );
					}
					if ( ! empty( $sm['tableCode'] ) ) {
						$item['tableCode'] = sanitize_text_field( (string) $sm['tableCode'] );
					}
					if ( isset( $sm['price'] ) ) {
						$item['price'] = max( 0, absint( $sm['price'] ) );
					}
					if ( isset( $sm['pricingBasis'] ) && in_array( (string) $sm['pricingBasis'], array( 'per_table', 'per_person' ), true ) ) {
						$item['pricingBasis'] = (string) $sm['pricingBasis'];
					}
					if ( isset( $sm['discountPercent'] ) ) {
						$item['discountPercent'] = max( 0, min( 90, absint( $sm['discountPercent'] ) ) );
					}
					if ( isset( $sm['durationMinutes'] ) && absint( $sm['durationMinutes'] ) >= 15 ) {
						$item['durationMinutes'] = max( 15, min( 720, absint( $sm['durationMinutes'] ) ) );
					}
					if ( ! empty( $sm['description'] ) ) {
						$item['description'] = sanitize_text_field( (string) $sm['description'] );
					}
					if ( isset( $sm['minOrderAmount'] ) && absint( $sm['minOrderAmount'] ) > 0 ) {
						$item['minOrderAmount'] = absint( $sm['minOrderAmount'] );
					}
					if ( isset( $sm['deviceType'] ) && in_array( (string) $sm['deviceType'], array( 'pc', 'ps5', 'ps4', 'xbox_series', 'vr', 'other' ), true ) ) {
						$item['deviceType'] = (string) $sm['deviceType'];
					}
					if ( isset( $sm['bookingMode'] ) && in_array( (string) $sm['bookingMode'], array( 'instant', 'approval' ), true ) ) {
						$item['bookingMode'] = (string) $sm['bookingMode'];
					}
					if ( isset( $sm['depositPercent'] ) && absint( $sm['depositPercent'] ) > 0 ) {
						$item['depositPercent'] = min( 100, absint( $sm['depositPercent'] ) );
					}
					if ( isset( $sm['freeCancelHours'] ) && absint( $sm['freeCancelHours'] ) > 0 ) {
						$item['freeCancelHours'] = min( 168, absint( $sm['freeCancelHours'] ) );
					}
					if ( isset( $sm['noShowPenaltyPercent'] ) && absint( $sm['noShowPenaltyPercent'] ) > 0 ) {
						$item['noShowPenaltyPercent'] = min( 100, absint( $sm['noShowPenaltyPercent'] ) );
					}
					if ( isset( $sm['amenities'] ) && is_array( $sm['amenities'] ) ) {
						$item['amenities'] = array_values( array_filter( array_map( 'sanitize_text_field', $sm['amenities'] ) ) );
					}
					if ( isset( $sm['serviceIds'] ) && is_array( $sm['serviceIds'] ) ) {
						$item['serviceIds'] = array_values( array_unique( array_filter( array_map( 'sanitize_text_field', $sm['serviceIds'] ) ) ) );
					}
					if ( isset( $sm['customKindLabel'] ) && trim( (string) $sm['customKindLabel'] ) !== '' ) {
						$item['customKindLabel'] = sanitize_text_field( (string) $sm['customKindLabel'] );
					}
					if ( isset( $sm['allowInPersonPayment'] ) ) {
						$res_mode = self::sanitize_payment_mode( $sm['allowInPersonPayment'] );
						if ( 'inherit' !== $res_mode ) { $item['allowInPersonPayment'] = $res_mode; }
					}
					if ( isset( $sm['serviceOverrides'] ) && is_array( $sm['serviceOverrides'] ) ) {
						$clean_ov = self::sanitize_service_overrides( $sm['serviceOverrides'] );
						if ( ! empty( $clean_ov ) ) { $item['serviceOverrides'] = $clean_ov; }
					}
				}
				$resources[] = $item;
			}
		}

		$public_growth = ( class_exists( 'KK_Growth_API' ) && method_exists( 'KK_Growth_API', 'get_public_tenant_growth_summary' ) )
			? KK_Growth_API::get_public_tenant_growth_summary( $tenants )
			: array();

		return array(
			'version'         => 1,
			'categories'      => self::get_json_option( self::OPT_CATEGORIES, self::default_categories() ),
			'featureCatalog'  => self::get_json_option( self::OPT_FEATURE_CATALOG, self::default_feature_catalog() ),
			'plans'           => self::get_json_option( self::OPT_PLANS, self::default_plans() ),
			'tenants'         => $tenants,
			'services'        => $services,
			'resources'       => $resources,
			'gallery'         => $gallery,
			'reviews'         => $reviews,
			'articleComments' => self::get_json_option( self::OPT_ARTICLE_COMMENTS, array() ),
			'navMenu'         => self::get_nav_menu(),
			'tenantGrowth'    => $public_growth,
			'siteConfig'      => self::get_merged_site_config(),
		);
	}

	public static function default_working_days(): array {
		$names = array( 'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه' );
		$out   = array();
		foreach ( $names as $i => $name ) {
			$out[] = array(
				'dayIndex'  => $i,
				'dayName'   => $name,
				'isOpen'    => $i < 6,
				'startTime' => 5 === $i ? '10:00' : '09:00',
				'endTime'   => 5 === $i ? '18:00' : '20:00',
			);
		}
		return $out;
	}

	public static function default_feature_catalog(): array {
		return array(
			// profile (13)
			array( 'key' => 'direct_contact', 'name' => 'نمایش اطلاعات تماس مستقیم', 'description' => 'شماره تلفن و نشانی دقیق کسب‌وکار بدون واسطه در پروفایل نمایش داده می‌شود.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'social_links_bio', 'name' => 'لینک شبکه‌های اجتماعی (اینستاگرام، واتساپ، تلگرام)', 'description' => 'دکمه‌های دسترسی سریع به شبکه‌های اجتماعی و پیام‌رسان‌های شما روی صفحه اختصاصی.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'show_prices', 'name' => 'نمایش شفاف تعرفه و قیمت خدمات', 'description' => 'هزینه دقیق هر خدمت، میز یا سیستم پیش از شروع رزرو نمایش داده می‌شود.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'service_duration_badge', 'name' => 'نمایش مدت‌زمان هر خدمت و ساعت پایان خودکار', 'description' => 'مدت اجرا (مثلاً ۴۵ دقیقه) روی هر خدمت دیده می‌شود و زمان پایان نوبت خودکار محاسبه می‌شود.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'gallery_portfolio', 'name' => 'گالری تصاویر و نمونه‌کار', 'description' => 'بارگذاری عکس محیط، تجهیزات و نمونه‌کارهای واقعی برای اعتماد بیشتر بازدیدکنندگان.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'multi_gallery_albums', 'name' => 'آلبوم‌های موضوعی متعدد و لایت‌باکس تمام‌صفحه', 'description' => 'تفکیک تصاویر در آلبوم‌های جداگانه با مرور اسلایدی و نمایش بزرگ‌نمایی‌شده.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'service_prep_note', 'name' => 'یادداشت آمادگی پیش از مراجعه روی خدمت', 'description' => 'توضیح نکات لازم قبل از حضور مشتری (مثلاً شستن مو یا همراه داشتن مدرک) روی خدمت و رسید.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'verified_reviews', 'name' => 'ثبت نظر و امتیاز ۵ ستاره واقعی مشتریان', 'description' => 'فقط مشتریانی که نوبت واقعی ثبت کرده‌اند اجازه امتیازدهی و نوشتن نظر دارند.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'dedicated_short_url', 'name' => 'لینک اختصاصی کوتاه برای بیو اینستاگرام', 'description' => 'آدرس مستقیم و کوتاه کسب‌وکار شما برای گذاشتن در بیو، استوری و کارت ویزیت دیجیتال.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'map_pin_discovery', 'name' => 'ثبت پین دقیق موقعیت روی نقشه تعاملی', 'description' => 'نمایش دقیق محل شما روی نقشه تا مشتریان اطراف با یک لمس پیدایتان کنند.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'google_maps_directions', 'name' => 'مسیریابی چندنقشه‌ای (نشان، بلد، ویز و گوگل‌مپ)', 'description' => 'مشتری روی صفحه و رسید دیجیتال با یک لمس از نشان، بلد، ویز یا گوگل‌مپ مسیر را باز می‌کند.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'directory_city_filter', 'name' => 'نمایش در دایرکتوری شهر، محله و فیلتر صنف', 'description' => 'کشف‌پذیری کسب‌وکار شما بر اساس استان، شهر، محله، صنف، وضعیت باز بودن و تخفیف‌ها.', 'group' => 'profile', 'globallyEnabled' => true ),
			array( 'key' => 'tenant_pwa_install', 'name' => 'نصب وب‌اپلیکیشن اختصاصی روی صفحه گوشی (PWA)', 'description' => 'مشتری می‌تواند صفحه شما را مثل یک اپلیکیشن مستقل روی اندروید و آیفون نصب کند.', 'group' => 'profile', 'globallyEnabled' => true ),
			// booking (18)
			array( 'key' => 'booking_24_7_calendar', 'name' => 'تقویم شمسی رزرو آنلاین ۲۴ ساعته', 'description' => 'مشتری در هر ساعت از شبانه‌روز روز و ساعت خالی را از روی تقویم شمسی انتخاب می‌کند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'anti_conflict_slots', 'name' => 'قفل ضدتداخل و نگهداری موقت ۵ دقیقه‌ای نوبت', 'description' => 'هنگام پرداخت آنلاین، بازه انتخاب‌شده موقتاً رزرو می‌شود تا دو نفر هم‌زمان یک ساعت را نگیرند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'online_payment', 'name' => 'اتصال به درگاه پرداخت و تسویه آنلاین', 'description' => 'امکان دریافت پیش‌پرداخت یا کل مبلغ خدمت در لحظه رزرو برای قطعی شدن نوبت.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'deposit_cancellation_policy', 'name' => 'درصد بیعانه اختصاصی به تفکیک هر خدمت', 'description' => 'تنظیم درصد پیش‌پرداخت جداگانه (۰ تا ۱۰۰٪) برای هر خدمت، میز یا کنسول بازی.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'deposit_remaining_breakdown', 'name' => 'نمایش شفاف تفکیک بیعانه و مانده در محل', 'description' => 'پیش از پرداخت، مبلغ بیعانه آنلاین و باقی‌مانده قابل تسویه در محل جداگانه نشان داده می‌شود.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'free_cancel_window', 'name' => 'تعیین مهلت لغو و جابه‌جایی رایگان نوبت', 'description' => 'مشخص کردن حداقل ساعت قبل از شروع که مشتری می‌تواند بدون جریمه نوبت را لغو کند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'late_cancel_penalty', 'name' => 'محاسبه خودکار جریمه لغو دیرهنگام و مبلغ بازگشت', 'description' => 'در صورت لغو نزدیک به ساعت نوبت، درصد جریمه و مبلغ قابل بازگشت خودکار محاسبه می‌شود.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'customer_reschedule_cancel', 'name' => 'لغو و پیگیری نوبت توسط مشتری از پنل کاربری', 'description' => 'مشتری بدون نیاز به تماس تلفنی، نوبت فعال خود را داخل حسابش مدیریت یا لغو می‌کند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'specialist_picker', 'name' => 'انتخاب مستقیم متخصص، صندلی یا میز دلخواه', 'description' => 'مشتری می‌تواند دقیقاً آرایشگر، پزشک، تکنسین یا جایگاه مورد نظر خود را برگزیند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'waitlist_alert', 'name' => 'ثبت درخواست در لیست انتظار ساعت‌های پر', 'description' => 'اگر بازه دلخواه مشتری پر باشد، شماره خود را ثبت می‌کند تا با آزاد شدن وقت مطلع شود.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'offline_calendar', 'name' => 'دانلود فایل تقویم نوبت با هشدار آفلاین (.ics)', 'description' => 'ثبت خودکار نوبت و زنگ یادآور در تقویم گوشی بدون نیاز به اتصال دائم اینترنت.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'cafe_seating_planner', 'name' => 'نقشه ۲ بعدی سالن/تراس و چیدمان میز کافه', 'description' => 'تعریف فضای باز و بسته، ظرفیت هر میز و قیمت‌گذاری به ازای میز یا هر نفر.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'gamenet_station_planner', 'name' => 'مدیریت کنسول‌ها و سیستم‌های بازی (PS5/PC/VR)', 'description' => 'ثبت PS5، PS4، Xbox، VR و PC با مشخصات سخت‌افزاری، تعرفه ساعتی و اتاق‌های VIP.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'vertical_floor_2d', 'name' => 'انتخاب گرافیکی ۲ بعدی صندلی، اتاق یا سانس', 'description' => 'نمایش بصری منابع متناسب با صنف (سالن، کلینیک، باشگاه یا تعمیرگاه) در لحظه رزرو.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'repeat_last_booking', 'name' => 'تکرار سریع آخرین نوبت مشتری با یک کلیک', 'description' => 'مشتری قدیمی همان خدمت و متخصص قبلی را بدون طی کردن دوباره فرم رزرو می‌کند.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'group_adjacent_booking', 'name' => 'رزرو گروهی و کنارهمی (۱ تا ۸ نفر)', 'description' => 'بررسی خودکار میزها، سیستم‌ها یا ظرفیت‌های موازی کنار هم برای گروه‌های چندنفره.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'digital_receipt_pass', 'name' => 'صدور کارت رسید دیجیتال QRدار و کد پیگیری', 'description' => 'پس از رزرو، رسید پشت‌ورو با کد پیگیری یکتا و QR برای ارائه سریع در پذیرش صادر می‌شود.', 'group' => 'booking', 'globallyEnabled' => true ),
			array( 'key' => 'wallet_checkout_redeem', 'name' => 'پرداخت خودکار از اعتبار کیف پول هنگام رزرو', 'description' => 'مشتری در مرحله تسویه می‌تواند موجودی کیف پولش را مستقیم از مبلغ قابل پرداخت کم کند.', 'group' => 'booking', 'globallyEnabled' => true ),
			// operations (12)
			array( 'key' => 'manual_phone_booking', 'name' => 'ثبت نوبت دستی برای مراجعان تلفنی و حضوری', 'description' => 'ثبت رزروهای بیرون از سایت روی همان تقویم آنلاین برای جلوگیری از تداخل ساعت‌ها.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'day_calendar_overview', 'name' => 'پیشخوان نوبت‌های امروز و نمای سریع برنامه روز', 'description' => 'مشاهده فوری تعداد مراجعات امروز، نوبت بعدی، درآمد تخمینی و درخواست‌های انتظار.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'appt_status_workflow', 'name' => 'تغییر وضعیت نوبت (تایید، انجام، لغو، عدم حضور)', 'description' => 'به‌روزرسانی وضعیت هر رزرو با یک لمس تا آمار درآمد و پرونده CRM دقیق بماند.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'daily_hours_override', 'name' => 'تغییر فوری ساعت کاری یا بستن موقت امروز', 'description' => 'اصلاح ساعت باز و بسته بودن یا تعطیلی اضطراری فقط برای امروز بدون تغییر برنامه هفتگی.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'holiday_calendar_manager', 'name' => 'مدیریت تقویم تعطیلات رسمی و مرخصی‌ها', 'description' => 'بستن خودکار روزهای تعطیل و بازه‌های مرخصی روی تقویم شمسی کل مجموعه.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'buffer_break_management', 'name' => 'تنظیم زمان استراحت میانی و تنفس بین نوبت‌ها', 'description' => 'تعریف فاصله خودکار پس از هر نوبت برای نظافت، آماده‌سازی ابزار و استراحت متخصص.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'delay_cascade_alert', 'name' => 'تاخیر زنده زنجیره‌ای (+۱۵/+۳۰/+۴۵ دقیقه)', 'description' => 'جابه‌جایی هم‌زمان همه نوبت‌های بعدی در روزهای شلوغ همراه با اعلان زمان جدید به مشتریان.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'customer_arrival_checkin', 'name' => 'ثبت ورود حضوری مشتری (چک‌این سریع پذیرش)', 'description' => 'ثبت دقیق ساعت حضور مشتری در محل با یک کلیک یا اسکن کد رسید برای محاسبه معطلی.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'zero_wait_guarantee', 'name' => 'ضمانت بدون معطلی و جبران خودکار کیف پول', 'description' => 'اگر انتظار مشتری از سقف تعهد مجموعه بگذرد، مبلغ جبران به کیف پولش واریز می‌شود.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'walk_in_live_queue', 'name' => 'صف زنده حضوری / صدور نوبت فوری NFC', 'description' => 'ثبت نام مراجعان حضوری در صف دیجیتال، صدور شماره نوبت و فراخوانی نفر بعدی.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'public_live_queue_privacy', 'name' => 'لینک عمومی وضعیت صف بدون افشای شماره تماس', 'description' => 'نمایش زنده نفرات صف با نام کوچک کوتاه‌شده تا حریم خصوصی مراجعان حفظ شود.', 'group' => 'operations', 'globallyEnabled' => true ),
			array( 'key' => 'direct_resource_qr', 'name' => 'لینک و QR اختصاصی هر صندلی، میز یا متخصص', 'description' => 'تولید لینک مستقیم برای هر منبع تا مشتری بدون گشتن بین گزینه‌ها مستقیم همان را رزرو کند.', 'group' => 'operations', 'globallyEnabled' => true ),
			// growth (18)
			array( 'key' => 'sms_reminder', 'name' => 'پیامک خودکار تایید و یادآور ۲۴ ساعت قبل', 'description' => 'ارسال خودکار پیامک تایید ثبت نوبت و یادآوری یک روز قبل برای کاهش فراموشی.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_post_visit_survey', 'name' => 'پیامک خودکار نظرسنجی و دعوت به امتیازدهی', 'description' => '۱ روز پس از تکمیل خدمت، پیامک تشکر همراه با لینک ثبت نظر ارسال می‌شود.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_winback_inactive', 'name' => 'پیامک خودکار بازگشت مشتریان غیرفعال (۳۰ روز)', 'description' => 'شناسایی مشتریانی که بیش از ۳۰ روز نیامده‌اند و ارسال پیامک با کد تخفیف بازگشت.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_birthday_greeting', 'name' => 'پیامک خودکار تبریک تولد با هدیه ویژه', 'description' => 'ارسال پیام تبریک و کد تخفیف در روز تولد ثبت‌شده در پرونده CRM مشتری.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_vip_priority_offer', 'name' => 'پیامک پیشنهاد اختصاصی برای مشتریان VIP', 'description' => 'اطلاع‌رسانی اولویت‌دار تخفیف‌های فصلی یا ساعت‌های خلوت فقط به مشتریان ویژه.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_dynamic_variables', 'name' => 'شخصی‌سازی متن پیامک با متغیرهای هوشمند', 'description' => 'درج خودکار نام مشتری، نام مجموعه، ساعت نوبت، کد تخفیف و لینک رزرو در متن پیام.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_segment_calculator', 'name' => 'شمارشگر کاراکتر و تعداد پارت پیامک فارسی', 'description' => 'محاسبه دقیق تعداد پارت (صفحه) هر پیامک پیش از ارسال برای کنترل هزینه.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_credit_packs', 'name' => 'مدیریت موجودی و بسته‌های شارژ پیامک', 'description' => 'مشاهده اعتبار باقی‌مانده پیامک و انتخاب بسته‌های شارژ از داخل پنل مدیریت.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'sms_marketing_campaigns', 'name' => 'اجرای کمپین پیامکی گروهی و تخفیفی', 'description' => 'ارسال پیام‌های مناسبتی، معرفی خدمت جدید و جشنواره‌های تخفیف به لیست مشتریان.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'analytics_panel', 'name' => 'داشبورد تحلیلی درآمد و نرخ تکمیل نوبت‌ها', 'description' => 'مقایسه عملکرد در بازه‌های ۷، ۳۰ و ۹۰ روزه همراه با میانگین مبلغ هر رزرو.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'hourly_peak_chart', 'name' => 'نمودار ساعات شلوغ و سهم درآمد هر خدمت/منبع', 'description' => 'تشخیص پرفروش‌ترین خدمات، پرکارترین متخصص‌ها و ساعت‌های اوج مراجعه در روز.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'lost_revenue_report', 'name' => 'گزارش زیان مالی ناشی از لغو و عدم حضور', 'description' => 'محاسبه دقیق مبلغ ازدست‌رفته بابت کنسلی و No-Show برای تصمیم‌گیری درباره بیعانه.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'net_profit_calculator', 'name' => 'محاسبه سود خالص، هزینه ثابت و پورسانت پرسنل', 'description' => 'کسر هزینه‌های جاری، متغیر و درصد پورسانت تیم از فروش برای نمایش سود واقعی.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'csv_safe_export', 'name' => 'خروجی امن اکسل/CSV از مشتریان و گزارش مالی', 'description' => 'دانلود فایل استاندارد جدول‌ها برای حسابداری، بررسی و بایگانی آفلاین.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'qr_poster', 'name' => 'پوستر چاپی آماده با کد QR صفحه رزرو', 'description' => 'تولید پوستر حرفه‌ای برای نصب روی شیشه ویترین، میز پذیرش یا صندوق مجموعه.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'golden_hour_discount', 'name' => 'تخفیف ساعت طلایی برای پر کردن ساعت‌های خلوت', 'description' => 'اعمال درصد تخفیف خودکار روی بازه‌های کم‌مراجعه روز برای افزایش درآمد کل.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'live_free_now_radar', 'name' => 'حضور در رادار «الان چه کسی خالیه؟» هر صنف', 'description' => 'نمایش خودکار زمان‌های خالی ۳۰ تا ۹۰ دقیقه آینده شما در دایرکتوری همان صنف و شهر.', 'group' => 'growth', 'globallyEnabled' => true ),
			array( 'key' => 'on_my_way_live_alert', 'name' => 'دریافت اعلان لحظه‌ای «دارم میام!» مشتری', 'description' => 'اطلاع از حرکت مشتریان رادار زنده به سمت شما همراه با زمان تقریبی رسیدن.', 'group' => 'growth', 'globallyEnabled' => true ),
			// loyalty (14)
			array( 'key' => 'customer_crm', 'name' => 'پرونده مشتری (CRM)، تاریخچه و دفتر بدهکار/بستانکار', 'description' => 'لیست مراجعان، سابقه خرید، ثبت بدهی و پرداخت اقساطی با محاسبه خودکار مانده حساب مشتری.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'crm_private_notes', 'name' => 'ثبت یادداشت محرمانه و توجه خاص برای مشتری', 'description' => 'ذخیره توضیحات داخلی (حساسیت‌ها، ترجیحات یا توافق‌ها) که فقط تیم شما می‌بیند.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'vip_customer_tagging', 'name' => 'برچسب‌گذاری VIP، وفادار، تازه‌وارد و دستی', 'description' => 'دسته‌بندی مشتریان با فیلترهای سریع برای ارائه خدمات بهتر و کمپین دقیق.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'crm_risk_tracking', 'name' => 'ردیابی مشتریان نیازمند پیگیری (لغو و عدم حضور)', 'description' => 'شناسایی خودکار افرادی که سابقه کنسلی مکرر یا عدم حضور دارند.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'crm_customer_sort_search', 'name' => 'جستجو و مرتب‌سازی مشتریان بر اساس خرید و مراجعه', 'description' => 'پیدا کردن سریع مشتری با نام، شماره یا یادداشت و مرتب‌سازی بر اساس ارزش خرید.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'customer_review_history_crm', 'name' => 'اتصال نظرات و امتیازهای مشتری به پرونده CRM', 'description' => 'نمایش دیدگاه‌های ثبت‌شده هر فرد در همان پرونده داخلی هنگام پیگیری یا تماس.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'loyalty_points_club', 'name' => 'باشگاه وفاداری امتیازی و آزادسازی جایزه', 'description' => 'محاسبه خودکار امتیاز به ازای مبلغ خرید و فعال شدن تخفیف وفاداری در سقف دلخواه.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'discount_promo_codes', 'name' => 'ساخت کد تخفیف درصدی و مبلغ ثابت', 'description' => 'تعریف کد تخفیف برای جشنواره‌ها، پیج اینستاگرام یا جذب مشتریان جدید.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'promo_usage_limits', 'name' => 'سقف استفاده، حداقل مبلغ و تاریخ انقضای کد', 'description' => 'کنترل دقیق شرایط مصرف هر کد تخفیف برای جلوگیری از ضرر یا سوءاستفاده.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'service_packages_bundle', 'name' => 'تعریف پکیج‌های چندجلسه‌ای با قیمت تخفیف‌دار', 'description' => 'فروش بسته‌های چندجلسه‌ای (مثل ۵ جلسه پوست یا اصلاح) همراه با مدت اعتبار.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'offers_packages_giftcards', 'name' => 'صدور کارت هدیه دیجیتال با اعتبار دلخواه', 'description' => 'ایجاد گیفت‌کارت برای مشتریان جهت هدیه دادن به دوستان و خانواده.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'gift_card_code_generator', 'name' => 'تولید خودکار کد یکتای هدیه و پیگیری مصرف', 'description' => 'ساخت تصادفی کد ایمن کارت هدیه، کپی یک‌کلیکه و نمایش وضعیت استفاده‌شده/آزاد.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'customer_wallet_cashback', 'name' => 'کیف پول داخلی و واریز کش‌بک خودکار', 'description' => 'برگشت درصدی از هزینه هر خدمت و بیعانه‌های لغوشده به اعتبار خرید بعدی مشتری.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			array( 'key' => 'service_passport', 'name' => 'پاسپورت خدمت و فرم پرسشنامه پیش از نوبت', 'description' => 'دریافت سوالات صنفی قبل از رزرو و ذخیره خودکار جزئیات فنی هر مشتری برای مراجعات بعدی.', 'group' => 'loyalty', 'globallyEnabled' => true ),
			// branches (10)
			array( 'key' => 'multi_branch_rbac', 'name' => 'مدیریت چندشعبه‌ای (برند مادر و شعب زیرمجموعه)', 'description' => 'راه‌اندازی و کنترل چند شعبه با هویت مستقل زیر چتر یک برند واحد.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'branch_quick_switcher', 'name' => 'جابه‌جایی فوری بین پنل شعب از یک حساب کاربری', 'description' => 'تغییر شعبه فعال با یک کلیک بدون خروج و ورود مجدد به پنل مدیریت.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'branch_invite_sync', 'name' => 'کد دعوت شعبه و کپی/همگام‌سازی مرکزی خدمات', 'description' => 'اتصال شعب جدید با کد دعوت و به‌روزرسانی هماهنگ تعرفه‌ها بین شعب.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'brand_shared_wallet_passport', 'name' => 'اشتراک کیف پول و پاسپورت خدمت بین شعب برند', 'description' => 'مشتری با همان اعتبار کیف پول و سوابق فنی در تمام شعب تایید‌شده برند پذیرفته می‌شود.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'branch_member_crud', 'name' => 'افزودن، ویرایش و حذف اعضای تیم هر شعبه', 'description' => 'مدیریت مستقیم همکاران و مسئولان هر شعبه توسط مالک برند یا مدیر مجاز.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'custom_team_roles', 'name' => 'تعریف نقش‌های دلخواه و محدودیت دسترسی منو', 'description' => 'تعیین دقیق بخش‌های قابل مشاهده و ویرایش برای منشی، متخصص یا مدیر شعبه.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'branch_health_diagnostics', 'name' => 'پایش سلامت تنظیمات، لینک و تکمیل پروفایل شعب', 'description' => 'تشخیص سریع شعب دارای اطلاعات ناقص، لینک مشکل‌دار یا خدمات غیرفعال.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'audit_activity_logs', 'name' => 'گزارش تاریخچه تغییرات تیم (Audit Log)', 'description' => 'ثبت دقیق زمان، کاربر و نوع تغییرات مهم در تنظیمات، خدمات، شعب و دسترسی‌ها.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'nfc_stand_card', 'name' => 'ساخت صفحه و لینک هوشمند استند لمسی NFC', 'description' => 'پیکربندی لینک استند رومیزی برای باز کردن سریع رزرو یا صف زنده با نزدیک کردن گوشی.', 'group' => 'branches', 'globallyEnabled' => true ),
			array( 'key' => 'ticket_support', 'name' => 'پشتیبانی تیکتی مستقیم داخل پنل با کد پیگیری', 'description' => 'ثبت سوال، درخواست فنی یا پیگیری مالی و دریافت پاسخ مستقیم از تیم پشتیبانی.', 'group' => 'branches', 'globallyEnabled' => true ),
			// branding (11)
			array( 'key' => 'custom_branding', 'name' => 'شخصی‌سازی رنگ اصلی برند در صفحه اختصاصی', 'description' => 'تنظیم رنگ شاخص متناسب با هویت بصری کسب‌وکار شما در دکمه‌ها و المان‌ها.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'scoped_theme_dark_light', 'name' => 'حالت روشن و تیره با کنتراست خوانای رنگ برند', 'description' => 'تنظیم خودکار شفافیت رنگ برند شما در هر دو تم روشن و تاریک برای خوانایی کامل.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'section_visibility_toggle', 'name' => 'فعال یا مخفی کردن انتخابی بخش‌های پروفایل', 'description' => 'کنترل نمایش یا پنهان‌سازی گالری، نظرات، ساعات کاری یا تماس روی صفحه عمومی.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'profile_layout_builder', 'name' => 'چیدمان دلخواه ترتیب بخش‌های صفحه کسب‌وکار', 'description' => 'تعیین ترتیب دلخواه نمایش خدمات، نمونه‌کارها، معرفی و نظرات مشتریان.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'favorite_businesses_sync', 'name' => 'نشان‌دار کردن صفحه شما در محبوب‌های مشتری', 'description' => 'مشتری صفحه شما را ذخیره می‌کند تا برای رزروهای بعدی سریع به آن برگردد.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'share_kit_modal', 'name' => 'کیت اشتراک‌گذاری سریع با لینک کوتاه و QR', 'description' => 'پنجره آماده برای کپی لینک، نمایش بارکد و ارسال سریع پروفایل در شبکه‌ها.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'opengraph_social_preview', 'name' => 'پیش‌نمایش حرفه‌ای لینک در شبکه‌ها (OpenGraph)', 'description' => 'نمایش تصویر، عنوان و توضیح جذاب هنگام ارسال لینک صفحه شما در تلگرام و واتساپ.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'seo_schema_visibility', 'name' => 'اسکیمای رسمی کسب‌وکار محلی برای گوگل', 'description' => 'تولید داده ساختاریافته (ساعت کاری، امتیاز، خدمات و آدرس) برای نمایش غنی در نتایج.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'canonical_sitemap_indexing', 'name' => 'آدرس استاندارد (Canonical) و نقشه سایت گوگل', 'description' => 'جلوگیری از صفحات تکراری و ثبت خودکار صفحه شما در ساختار sitemap برای ایندکس سریع.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'remove_branding', 'name' => 'حذف امضای «قدرت‌گرفته از کی خالیه» از پایین صفحه', 'description' => 'پاک کردن نام پلتفرم از فوتر پروفایل برای تجربه اختصاصی و مستقل برند شما.', 'group' => 'branding', 'globallyEnabled' => true ),
			array( 'key' => 'verified_trust_badge', 'name' => 'نشان تایید اصالت پلتفرم (تیک آبی)', 'description' => 'نمایش نشان اعتبارسنجی‌شده در دایرکتوری، نقشه و صفحه اختصاصی کسب‌وکار شما.', 'group' => 'branding', 'globallyEnabled' => true ),
		);
	}

	public static function default_plans(): array {
		$all_keys = array_column( self::default_feature_catalog(), 'key' );
		$free_on  = array(
			'direct_contact', 'social_links_bio', 'service_duration_badge', 'gallery_portfolio',
			'service_prep_note', 'verified_reviews', 'dedicated_short_url', 'map_pin_discovery',
			'google_maps_directions', 'directory_city_filter',
			'booking_24_7_calendar', 'anti_conflict_slots', 'customer_reschedule_cancel',
			'specialist_picker', 'repeat_last_booking', 'digital_receipt_pass',
			'manual_phone_booking', 'day_calendar_overview', 'appt_status_workflow',
			'daily_hours_override', 'holiday_calendar_manager', 'buffer_break_management',
			'customer_arrival_checkin', 'live_free_now_radar',
			'customer_crm', 'crm_private_notes', 'crm_customer_sort_search', 'customer_review_history_crm',
			'ticket_support', 'scoped_theme_dark_light', 'favorite_businesses_sync',
			'share_kit_modal', 'opengraph_social_preview', 'seo_schema_visibility', 'canonical_sitemap_indexing',
		);
		$pro_off  = array(
			'multi_branch_rbac', 'branch_quick_switcher', 'branch_invite_sync', 'brand_shared_wallet_passport',
			'branch_member_crud', 'custom_team_roles', 'branch_health_diagnostics', 'audit_activity_logs',
			'remove_branding',
		);
		$free_map = array();
		$pro_map  = array();
		$grow_map = array();
		foreach ( $all_keys as $k ) {
			$free_map[ $k ] = in_array( $k, $free_on, true );
			$pro_map[ $k ]  = ! in_array( $k, $pro_off, true );
			$grow_map[ $k ] = true;
		}
		return array(
			array(
				'id'                     => 'free',
				'name'                   => 'رایگان',
				'audience'               => 'برای شروع سریع کسب‌وکارهای تازه و تست نوبت‌گیری آنلاین',
				'monthlyPrice'           => 0,
				'isRecommended'          => false,
				'isActive'               => true,
				'badgeText'              => 'شروع رایگان',
				'displayOrder'           => 1,
				'customHighlightBullets' => array(
					'صفحه اختصاصی با لینک کوتاه، نقشه، مسیریابی و سئو محلی',
					'تقویم ۲۴ ساعته ضدتداخل، ثبت نوبت دستی، تعطیلات و زمان تنفس',
					'رسید QRدار، CRM پایه، محبوب‌ها، رادار آزاد و پشتیبانی تیکتی',
				),
				'features'               => $free_map,
				'limits'                 => array( 'maxServices' => 3, 'maxGalleryItems' => 2, 'maxMonthlyBookings' => 25 ),
			),
			array(
				'id'                     => 'pro',
				'name'                   => 'حرفه‌ای',
				'audience'               => 'برای سالن‌ها، کلینیک‌ها و مجموعه‌های فعال با جریان نوبت روزانه',
				'monthlyPrice'           => 390000,
				'isRecommended'          => true,
				'isActive'               => true,
				'badgeText'              => 'پیشنهاد ویژه',
				'displayOrder'           => 2,
				'customHighlightBullets' => array(
					'تمام امکانات پایه به‌علاوه بیعانه، جریمه لغو و کیف پول',
					'چیدمان ۲ بعدی کافه/گیم‌نت/سالن، صف حضوری NFC و QR میز',
					'۵ نوع پیامک خودکار، باشگاه وفاداری، سود خالص و گزارش زیان',
				),
				'features'               => $pro_map,
				'limits'                 => array( 'maxServices' => 12, 'maxGalleryItems' => 10, 'maxMonthlyBookings' => 250 ),
			),
			array(
				'id'                     => 'growth',
				'name'                   => 'رشد',
				'audience'               => 'برای برندهای چندسرویس و مجموعه‌های پرمراجعه با نیاز به کنترل کامل',
				'monthlyPrice'           => 790000,
				'isRecommended'          => false,
				'isActive'               => true,
				'badgeText'              => 'نامحدود و اختصاصی',
				'displayOrder'           => 3,
				'customHighlightBullets' => array(
					'تمام ۹۶ قابلیت جزء‌به‌جزء پلتفرم با ظرفیت کاملاً نامحدود',
					'مدیریت چندشعبه‌ای، کد دعوت، همگام‌سازی خدمات و لاگ تغییرات',
					'نقش‌های تیمی، کیف پول/پاسپورت مشترک شعب و حذف امضای پلتفرم',
				),
				'features'               => $grow_map,
				'limits'                 => array( 'maxServices' => -1, 'maxGalleryItems' => -1, 'maxMonthlyBookings' => -1 ),
			),
		);
	}

	public static function default_categories(): array {
		return array(
			array( 'id' => 'cat-barber', 'name' => 'آرایشگاه مردانه', 'shortName' => 'آرایشگاه', 'slug' => 'barber', 'description' => 'اصلاح مو، ریش و خدمات داماد بدون معطلی', 'themePreset' => 'barber', 'serviceLabel' => 'خدمت', 'bookingVerb' => 'رزرو نوبت', 'coverImage' => '/images/biz-barber.webp', 'streetImage' => '/images/street-barber.webp', 'isActive' => true ),
			array( 'id' => 'cat-beauty', 'name' => 'سالن زیبایی بانوان', 'shortName' => 'زیبایی', 'slug' => 'beauty', 'description' => 'میکاپ، رنگ و لایت، ناخن و مراقبت پوست', 'themePreset' => 'beauty', 'serviceLabel' => 'خدمت زیبایی', 'bookingVerb' => 'رزرو وقت', 'coverImage' => '/images/biz-beauty.webp', 'streetImage' => '/images/street-beauty.webp', 'isActive' => true ),
			array( 'id' => 'cat-gamenet', 'name' => 'گیم‌نت و کلوپ بازی', 'shortName' => 'گیم‌نت', 'slug' => 'gamenet', 'description' => 'کنسول PS5، سیستم‌های گیمینگ و اتاق VIP', 'themePreset' => 'gamenet', 'serviceLabel' => 'پکیج بازی', 'bookingNoun' => 'رزرو', 'bookingVerb' => 'رزرو سیستم', 'coverImage' => '/images/biz-gamenet.webp', 'streetImage' => '/images/street-gamenet.webp', 'isActive' => true ),
			array( 'id' => 'cat-mechanic', 'name' => 'تعمیرگاه و دیتیلینگ خودرو', 'shortName' => 'تعمیرگاه', 'slug' => 'mechanic', 'description' => 'سرویس دوره‌ای، دیاگ، کارواش نانو و سرامیک', 'themePreset' => 'mechanic', 'serviceLabel' => 'سرویس خودرو', 'bookingNoun' => 'پذیرش', 'bookingVerb' => 'ثبت پذیرش', 'coverImage' => '/images/biz-mechanic.webp', 'streetImage' => '/images/street-mechanic.webp', 'isActive' => true ),
			array( 'id' => 'cat-cafe', 'name' => 'کافه و فضای کار اشتراکی', 'shortName' => 'کافه', 'slug' => 'cafe', 'description' => 'رزرو میز مطالعه، اتاق جلسه و دورهمی', 'themePreset' => 'cafe', 'serviceLabel' => 'میز و فضا', 'bookingNoun' => 'رزرو', 'bookingVerb' => 'رزرو میز', 'coverImage' => '/images/biz-cafe.webp', 'streetImage' => '/images/street-cafe.webp', 'isActive' => true ),
			array( 'id' => 'cat-clinic', 'name' => 'کلینیک و مطب', 'shortName' => 'کلینیک', 'slug' => 'clinic', 'description' => 'نوبت‌دهی آنلاین پزشکان متخصص، دندانپزشکی، فیزیوتراپی و اتاق‌های معاینه', 'themePreset' => 'clinic', 'serviceLabel' => 'خدمت درمانی', 'bookingNoun' => 'نوبت', 'bookingVerb' => 'رزرو نوبت ویزیت', 'coverImage' => '/images/biz-clinic.webp', 'streetImage' => '/images/street-clinic.webp', 'isActive' => true ),
			array( 'id' => 'cat-sports', 'name' => 'سالن ورزشی', 'shortName' => 'ورزشی', 'slug' => 'sports', 'description' => 'رزرو آنلاین سانس سالن‌های چندمنظوره، زمین پدل و تمرین خصوصی', 'themePreset' => 'sports', 'serviceLabel' => 'سانس و فضا', 'bookingNoun' => 'رزرو', 'bookingVerb' => 'رزرو سانس ورزشی', 'coverImage' => '/images/biz-sports.webp', 'streetImage' => '/images/street-sports.webp', 'isActive' => true ),
		);
	}

	public static function default_nav_menu(): array {
		return array(
			array( 'id' => 'nav-businesses', 'label' => 'کسب‌وکارها', 'actionType' => 'view', 'target' => 'businesses', 'isVisible' => true, 'children' => array() ),
			array( 'id' => 'nav-plans', 'label' => 'پلن‌ها و امکانات', 'actionType' => 'view', 'target' => 'plans', 'isVisible' => true, 'children' => array() ),
			array( 'id' => 'nav-articles', 'label' => 'مقالات', 'actionType' => 'view', 'target' => 'articles', 'isVisible' => true, 'children' => array() ),
			array( 'id' => 'nav-register', 'label' => 'ثبت کسب‌وکار', 'actionType' => 'view', 'target' => 'register-business', 'isVisible' => true, 'children' => array() ),
			array( 'id' => 'nav-about', 'label' => 'درباره ما', 'actionType' => 'view', 'target' => 'about', 'isVisible' => true, 'children' => array() ),
			array( 'id' => 'nav-contact', 'label' => 'تماس با ما', 'actionType' => 'view', 'target' => 'contact', 'isVisible' => true, 'children' => array() ),
		);
	}

	public static function default_site_config(): array {
		return array(
			'header' => array(
				'brandFirst'        => 'کی',
				'brandSecond'       => 'خالیه',
				'brandTagline'      => 'نوبت‌دهی آنلاین کسب‌وکارهای محلی',
				'primaryCtaLabel'   => 'مشاهده کسب‌وکارها',
				'secondaryCtaLabel' => 'ثبت کسب‌وکار',
				'showSecondaryCta'  => false,
				'loginCtaLabel'     => 'ورود',
				'panelCtaLabel'     => 'پنل کاربری',
			),
			'home' => array(
				'heroKickerPrefix' => 'نوبت آنلاین بدون تماس برای',
				'heroTitleLine1'   => 'همه‌جا پره؟',
				'heroTitleAccent'  => 'اینجا می‌بینی کی خالیه!',
				'heroSubtitle'     => 'خدمات و نمونه‌کارها رو ببین، ساعت آزاد رو انتخاب کن و با چند کلیک ساده نوبتت رو قطعی کن.',
				'heroPrimaryBtn'   => 'مشاهده کسب‌وکارها',
				'heroSecondaryBtn' => 'کسب‌وکارم رو ثبت کنم',
				'mapSectionTitle'  => 'جستجو و لیست کسب‌وکارها روی نقشه',
				'mapSectionSubtitle' => 'بر اساس نوع کسب‌وکار، نام، خدمت، استان یا شهر جستجو کن.',
				'stepsTitle'       => 'رزرو نوبت فقط در ۴ قدم ساده',
				'stepsSubtitle'    => 'بدون معطلی پشت خط و کاملاً شفاف از جستجو تا کد پیگیری',
				'featuresTitle'    => 'ساده برای مشتری، دقیق برای صاحب کار',
				'featuresSubtitle' => 'ویژگی‌ها به‌صورت خودکار تغییر می‌کنند؛ با هاور یا کلیک ثابت می‌مانند.',
				'showcaseTitle'    => 'نمونه صفحات اختصاصی کسب‌وکارها',
				'showcaseSubtitle' => 'ببین هر مجموعه چطور خدمات و تقویم رزرو را با هویت اختصاصی خودش نمایش می‌دهد.',
				'guidesTitle'      => 'راهنما و مقالات کاربردی',
				'guidesSubtitle'   => 'مطالب کوتاه و عملی برای مدیریت بهتر زمان و رشد رزرو آنلاین کسب‌وکارها',
				'faqTitle'         => 'سوالات پرتکرار',
				'faqSubtitle'      => 'پاسخ سوالات رایج مشتریان و صاحبان کسب‌وکار را ببین.',
				'finalCtaTitle'    => 'الان کدوم کار رو می‌خوای انجام بدی؟',
				'finalCtaSubtitle' => 'مسیرت رو انتخاب کن تا مستقیم وارد بخش مورد نظرت بشی.',
			),
			'aboutPage' => array(
				'kicker'               => 'داستان و مأموریت کی خالیه',
				'title'                => 'درباره کی خالیه؛ پایان انتظار و تماس‌های بی‌پاسخ',
				'lead'                 => 'کی خالیه برای ساده کردن ارتباط روزمره میان مشتریان و کسب‌وکارهای خدماتی ایران ساخته شده است.',
				'storyHeading'         => 'چرا کی خالیه را ساختیم؟',
				'storyParagraphs'      => array(
					'هر روز هزاران نفر برای گرفتن یک نوبت ساده بارها تماس می‌گیرند یا پشت در مغازه‌ها معطل می‌مانند.',
					'کی خالیه این نیاز را با ویترین اختصاصی، تقویم هوشمند ضدتداخل و نقشه محلی برطرف می‌کند.',
				),
				'featuresHeading'      => 'ویژگی‌های کلیدی پلتفرم',
				'featuresSubtitle'     => 'ابزارهایی برای نظم، سرعت و رشد واقعی کسب‌وکارها.',
				'businessesHeading'    => 'کسب‌وکارهای فعال در کی خالیه',
				'businessesSubtitle'   => 'نمونه‌ای از اصناف فعال در پلتفرم.',
				'testimonialsHeading'  => 'نظرات مدیران کسب‌وکار درباره کی خالیه',
				'testimonialsSubtitle' => 'تجربه واقعی صاحبان کسب‌وکارها.',
			),
			'contactPage' => array(
				'kicker'           => 'ارتباط مستقیم و پشتیبانی',
				'title'            => 'تماس با ما و پشتیبانی کی خالیه',
				'subtitle'         => 'سوالی درباره ثبت کسب‌وکار، پلن‌ها یا نوبت‌ها دارید؟ از راه‌های زیر یا فرم پیام استفاده کنید.',
				'channelsHeading'  => 'راه‌های ارتباطی سریع',
				'formHeading'      => 'ارسال پیام مستقیم به تیم کی خالیه',
				'formSubtitle'     => 'پیام شما مستقیماً در صندوق مدیریت ثبت می‌شود.',
				'officeAddress'    => 'تهران، بلوار نلسون ماندلا، کوچه ناهید شرقی، استودیو کی خالیه',
				'workingHoursText' => 'شنبه تا پنجشنبه، ساعت ۹ تا ۲۱',
			),
			'footer' => array(
				'aboutTitle'            => 'درباره کی خالیه',
				'aboutHeading'          => 'پلتفرم هوشمند رزرو آنلاین نوبت و کشف کسب‌وکارهای محلی',
				'aboutDescription'      => 'کی خالیه ویترین شفاف خدمات و زمان‌های آزاد اصناف است تا مشتریان بدون تماس و معطلی نوبت بگیرند.',
				'aboutNote'             => 'پشتیبانی مستمر برای مشتریان و تیکت اختصاصی در پنل مدیران کسب‌وکار.',
				'customerServicesTitle' => 'خدمات مشتریان',
				'customerServices'      => array(
					array( 'id' => 'fc-1', 'label' => 'کشف کسب‌وکارها و ساعت‌های خالی', 'description' => 'مشاهده فوری خدمات و قیمت‌ها', 'action' => 'businesses', 'enabled' => true ),
					array( 'id' => 'fc-2', 'label' => 'جستجو روی نقشه محلی', 'description' => 'یافتن نزدیک‌ترین مجموعه اطراف شما', 'action' => 'map', 'enabled' => true ),
					array( 'id' => 'fc-3', 'label' => 'درباره ما و تجربه مدیران', 'description' => 'داستان کی خالیه و نظرات کسب‌وکارها', 'action' => 'about', 'enabled' => true ),
					array( 'id' => 'fc-4', 'label' => 'تماس با پشتیبانی', 'description' => 'راه‌های ارتباطی و فرم ارسال پیام', 'action' => 'contact', 'enabled' => true ),
				),
				'managerServicesTitle'  => 'خدمات مدیران کسب‌وکار',
				'managerServices'       => array(
					array( 'id' => 'fm-1', 'label' => 'ثبت کسب‌وکار و صفحه اختصاصی', 'description' => 'ساخت سریع ویترین و تقویم رزرو آنلاین', 'action' => 'register-business', 'enabled' => true ),
					array( 'id' => 'fm-2', 'label' => 'پلن‌های اشتراک و امکانات', 'description' => 'مقایسه شفاف تعرفه‌ها و قابلیت‌ها', 'action' => 'plans', 'enabled' => true ),
					array( 'id' => 'fm-3', 'label' => 'ارسال تیکت مستقیم به ما', 'description' => 'ارتباط سریع مدیران کسب‌وکار با تیم پشتیبانی', 'action' => 'ticket', 'enabled' => true ),
				),
				'bottomTagline'         => 'پلتفرم جامع نوبت‌دهی آنلاین و ویترین محلی کسب‌وکارها · کی خالیه',
			),
			'articles'        => array(),
			'testimonials'    => array(),
			'supportChannels' => array(
				array( 'id' => 'sup-ticket', 'label' => 'ارسال تیکت پشتیبانی مدیران', 'value' => 'ثبت مستقیم در پنل مدیریت', 'hint' => 'پیگیری فوری فنی و پلن', 'href' => '#manager-tickets', 'type' => 'ticket', 'enabled' => true ),
				array( 'id' => 'sup-phone', 'label' => 'تماس با پشتیبانی', 'value' => '۰۲۱-۹۱۰۰۰۰۰۰', 'hint' => 'پاسخ‌گویی ۹ تا ۲۱', 'href' => 'tel:02191000000', 'type' => 'phone', 'enabled' => true ),
				array( 'id' => 'sup-email', 'label' => 'ایمیل پشتیبانی', 'value' => 'support@keykhalie.ir', 'hint' => 'پاسخ‌گویی رسمی و همکاری', 'href' => 'mailto:support@keykhalie.ir', 'type' => 'email', 'enabled' => true ),
			),
			'mobileNav'       => array(
				array( 'id' => 'mnav-home', 'label' => 'خانه', 'iconName' => 'home', 'actionType' => 'view', 'target' => 'home', 'isVisible' => true ),
				array( 'id' => 'mnav-businesses', 'label' => 'کسب‌وکارها', 'iconName' => 'store', 'actionType' => 'view', 'target' => 'businesses', 'isVisible' => true ),
				array( 'id' => 'mnav-map', 'label' => 'نقشه اطراف', 'iconName' => 'map-pin', 'actionType' => 'map', 'target' => 'kk-nearby-map', 'isVisible' => true ),
				array( 'id' => 'mnav-panel', 'label' => 'نوبت‌های من', 'iconName' => 'calendar-check', 'actionType' => 'panel_or_auth', 'target' => 'customer', 'isVisible' => true ),
			),
			'roadmap'         => array(
				'eyebrow'         => 'مسیر رزرو هوشمند',
				'outcomeTitle'    => 'نتیجه نهایی: نوبت شما بدون معطلی قطعی شد!',
				'outcomeSubtitle' => 'کد پیگیری اختصاصی صادر می‌شود، جایگاه شما در صف زنده شفاف است و یادآور خودکار پیامکی قبل از ساعت رزرو برایتان آماده می‌شود.',
				'outcomeBadge'     => 'نوبت آماده و تاییدشده',
				'outcomeCtaLabel'  => 'مشاهده کسب‌وکارها و رزرو نوبت',
				'outcomeCtaTarget' => 'businesses',
				'steps'            => array(
					array( 'id' => 'step-search', 'stepNumber' => '۰۱', 'title' => 'جستجو روی نقشه یا محله', 'description' => 'نزدیک‌ترین کسب‌وکار متناسب با صنف و محدوده‌ات را سریع پیدا کن.', 'iconName' => 'map-pin', 'enabled' => true ),
					array( 'id' => 'step-service', 'stepNumber' => '۰۲', 'title' => 'انتخاب خدمت و متخصص', 'description' => 'قیمت شفاف، مدت‌زمان، نظرات مشتریان قبلی و متخصص دلخواه را ببین.', 'iconName' => 'scissors', 'enabled' => true ),
					array( 'id' => 'step-slot', 'stepNumber' => '۰۳', 'title' => 'انتخاب ساعت آزاد واقعی', 'description' => 'بدون تماس تلفنی بازه خالی را انتخاب کن یا در لیست انتظار ثبت شو.', 'iconName' => 'calendar-check', 'enabled' => true ),
					array( 'id' => 'step-confirm', 'stepNumber' => '۰۴', 'title' => 'کد پیگیری و یادآور', 'description' => 'نوبتت فوری ثبت می‌شود و وضعیت صف و یادآور پیامکی برایت آماده است.', 'iconName' => 'check-circle', 'enabled' => true ),
				),
			),
			'pageMeta' => array(
				'home'              => array( 'title' => 'کی خالیه | رزرو آنلاین نوبت و کشف کسب‌وکارهای آزاد', 'subtitle' => 'جستجو روی نقشه و رزرو آنلاین', 'seoTitle' => 'کی خالیه | رزرو آنلاین نوبت کسب‌وکارها', 'metaDescription' => 'مشاهده ساعات آزاد و رزرو آنلاین نوبت بدون تماس در کی خالیه.' ),
				'businesses'        => array( 'title' => 'فهرست کسب‌وکارهای فعال', 'subtitle' => 'جستجو و فیلتر اصناف', 'seoTitle' => 'کسب‌وکارهای فعال | کی خالیه', 'metaDescription' => 'لیست کامل کسب‌وکارهای فعال در کی خالیه با نقشه و فیلتر شهر.' ),
				'plans'             => array( 'title' => 'پلن‌های اشتراک و امکانات', 'subtitle' => 'مقایسه شفاف تعرفه‌ها', 'seoTitle' => 'پلن‌های اشتراک | کی خالیه', 'metaDescription' => 'پلن‌های رایگان، حرفه‌ای و رشد کی خالیه.' ),
				'register-business' => array( 'title' => 'ثبت کسب‌وکار جدید در کی خالیه', 'subtitle' => 'ساخت ویترین اختصاصی', 'seoTitle' => 'ثبت کسب‌وکار | کی خالیه', 'metaDescription' => 'صفحه اختصاصی کسب‌وکار خود را بسازید.' ),
				'about'             => array( 'title' => 'درباره ما', 'subtitle' => 'آشنایی با کی خالیه', 'seoTitle' => 'درباره ما | کی خالیه', 'metaDescription' => 'درباره پلتفرم نوبت‌دهی کی خالیه و نظرات مدیران.' ),
				'contact'           => array( 'title' => 'تماس با ما', 'subtitle' => 'راه‌های ارتباطی و فرم پیام', 'seoTitle' => 'تماس با ما | کی خالیه', 'metaDescription' => 'فرم تماس مستقیم و راه‌های پشتیبانی کی خالیه.' ),
			),
			'featureTabs'     => array(),
			'bookingBoard'    => array(
				'highlights' => array(),
				'stories'    => array(),
			),
			'heroScenarios'   => array(),
			'mediaSlots'      => array(
				'heroMobileBackdrop' => '/images/hero-mobile-backdrop.webp',
				'plansBanner'        => '/images/3d-plans-growth.webp',
				'contactStudio'      => '/images/contact-studio-scene.webp',
				'registerVisual'     => '/images/3d-store-launch.webp',
			),
			'roleDefinitions' => array(),
			'customPages'     => array(),
		);
	}
}
