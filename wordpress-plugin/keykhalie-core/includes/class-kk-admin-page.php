<?php
/**
 * WordPress Dashboard Admin Control Panel ("کی خالیه")
 * Lets the platform owner edit ALL site texts, header/footer, SEO meta, feature flags,
 * plans, categories, per-manager feature overrides, and support tickets directly from WordPress.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Admin_Page {

	public static function init(): void {
		add_action( 'admin_menu', array( __CLASS__, 'register_menu' ) );
		add_action( 'admin_post_kk_save_settings', array( __CLASS__, 'handle_save_settings' ) );
		add_action( 'admin_post_kk_save_tenant_overrides', array( __CLASS__, 'handle_save_tenant_overrides' ) );
	}

	public static function register_menu(): void {
		add_menu_page(
			'مدیریت پلتفرم کی خالیه',
			'کی خالیه',
			'manage_options',
			'keykhalie-core',
			array( __CLASS__, 'render_dashboard' ),
			'dashicons-calendar-alt',
			3
		);

		add_submenu_page(
			'keykhalie-core',
			'تنظیمات سایت و متون',
			'تنظیمات سایت و متون',
			'manage_options',
			'keykhalie-core',
			array( __CLASS__, 'render_dashboard' )
		);
	}

	public static function handle_save_settings(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'عدم دسترسی.' );
		}
		check_admin_referer( 'kk_admin_save_action', 'kk_admin_nonce' );

		$tab         = isset( $_POST['kk_tab'] ) ? sanitize_key( wp_unslash( $_POST['kk_tab'] ) ) : 'general';
		$site_config = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_SITE_CONFIG, KK_WP_Sync::default_site_config() );

		if ( 'general' === $tab ) {
			if ( isset( $_POST['header'] ) && is_array( $_POST['header'] ) ) {
				$posted_header = wp_unslash( $_POST['header'] );
				$site_config['header']['showSecondaryCta'] = ! empty( $posted_header['showSecondaryCta'] );
				foreach ( $posted_header as $k => $v ) {
					if ( 'showSecondaryCta' === $k ) {
						continue;
					}
					if ( 'brandLogoImage' === $k ) {
						$site_config['header']['brandLogoImage'] = KK_Security::sanitize_safe_image_src( (string) $v, '' );
					} else {
						$site_config['header'][ sanitize_text_field( (string) $k ) ] = sanitize_text_field( (string) $v );
					}
				}
			}
			if ( isset( $_POST['home'] ) && is_array( $_POST['home'] ) ) {
				foreach ( wp_unslash( $_POST['home'] ) as $k => $v ) {
					$site_config['home'][ sanitize_text_field( (string) $k ) ] = sanitize_textarea_field( (string) $v );
				}
			}
			if ( isset( $_POST['footer'] ) && is_array( $_POST['footer'] ) ) {
				foreach ( wp_unslash( $_POST['footer'] ) as $k => $v ) {
					if ( is_string( $v ) ) {
						$site_config['footer'][ sanitize_text_field( (string) $k ) ] = sanitize_textarea_field( $v );
					}
				}
			}
			if ( isset( $_POST['roadmap'] ) && is_array( $_POST['roadmap'] ) ) {
				$rm = wp_unslash( $_POST['roadmap'] );
				foreach ( array( 'eyebrow', 'outcomeTitle', 'outcomeSubtitle', 'outcomeBadge', 'outcomeCtaLabel', 'outcomeCtaTarget' ) as $rk ) {
					if ( isset( $rm[ $rk ] ) ) {
						$site_config['roadmap'][ $rk ] = sanitize_textarea_field( (string) $rm[ $rk ] );
					}
				}
			}
			if ( isset( $_POST['mobileNavJson'] ) ) {
				$decoded_mnav = json_decode( (string) wp_unslash( $_POST['mobileNavJson'] ), true );
				if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded_mnav ) ) {
					$site_config['mobileNav'] = array_values( $decoded_mnav );
				}
			}
			if ( isset( $_POST['mobileNavByRoleJson'] ) ) {
				$decoded_mnav_roles = json_decode( (string) wp_unslash( $_POST['mobileNavByRoleJson'] ), true );
				if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded_mnav_roles ) ) {
					$site_config['mobileNavByRole'] = $decoded_mnav_roles;
				}
			}
			if ( isset( $_POST['homeLayoutJson'] ) ) {
				$decoded_layout = json_decode( (string) wp_unslash( $_POST['homeLayoutJson'] ), true );
				if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded_layout ) ) {
					$site_config['homeLayout'] = array_values( $decoded_layout );
				}
			}
			if ( isset( $_POST['themePaletteJson'] ) ) {
				$decoded_palette = json_decode( (string) wp_unslash( $_POST['themePaletteJson'] ), true );
				if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded_palette ) ) {
					$site_config['themePalette'] = $decoded_palette;
				}
			}
			if ( isset( $_POST['panelMenusJson'] ) ) {
				$decoded_pmenus = json_decode( (string) wp_unslash( $_POST['panelMenusJson'] ), true );
				if ( JSON_ERROR_NONE === json_last_error() && is_array( $decoded_pmenus ) ) {
					$site_config['panelMenus'] = $decoded_pmenus;
				}
			}
			KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_SITE_CONFIG, $site_config );
		} elseif ( 'pages' === $tab ) {
			if ( isset( $_POST['aboutPage'] ) && is_array( $_POST['aboutPage'] ) ) {
				foreach ( wp_unslash( $_POST['aboutPage'] ) as $k => $v ) {
					if ( 'storyParagraphsText' === $k ) {
						$lines = array_values( array_filter( array_map( 'trim', explode( "\n", sanitize_textarea_field( (string) $v ) ) ) ) );
						$site_config['aboutPage']['storyParagraphs'] = $lines;
					} else {
						$site_config['aboutPage'][ sanitize_text_field( (string) $k ) ] = sanitize_textarea_field( (string) $v );
					}
				}
			}
			if ( isset( $_POST['contactPage'] ) && is_array( $_POST['contactPage'] ) ) {
				foreach ( wp_unslash( $_POST['contactPage'] ) as $k => $v ) {
					$site_config['contactPage'][ sanitize_text_field( (string) $k ) ] = sanitize_textarea_field( (string) $v );
				}
			}
			if ( isset( $_POST['pageMeta'] ) && is_array( $_POST['pageMeta'] ) ) {
				foreach ( wp_unslash( $_POST['pageMeta'] ) as $slug => $meta_vals ) {
					if ( is_array( $meta_vals ) ) {
						$clean_slug = sanitize_key( (string) $slug );
						foreach ( $meta_vals as $mk => $mv ) {
							$site_config['pageMeta'][ $clean_slug ][ sanitize_text_field( (string) $mk ) ] = sanitize_textarea_field( (string) $mv );
						}
					}
				}
			}
			KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_SITE_CONFIG, $site_config );
		} elseif ( 'features' === $tab ) {
			$catalog = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, KK_WP_Sync::default_feature_catalog() );
			$enabled = isset( $_POST['feature_enabled'] ) && is_array( $_POST['feature_enabled'] )
				? array_map( 'sanitize_key', wp_unslash( $_POST['feature_enabled'] ) )
				: array();
			foreach ( $catalog as $idx => $feat ) {
				$catalog[ $idx ]['globallyEnabled'] = in_array( $feat['key'], $enabled, true );
			}
			KK_WP_Sync::save_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, $catalog );

			if ( isset( $_POST['kk_frontend_url'] ) ) {
				update_option( 'kk_frontend_url', esc_url_raw( wp_unslash( $_POST['kk_frontend_url'] ) ) );
			}
		}

		wp_safe_redirect( add_query_arg( array( 'page' => 'keykhalie-core', 'tab' => $tab, 'saved' => '1' ), admin_url( 'admin.php' ) ) );
		exit;
	}

	public static function handle_save_tenant_overrides(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'عدم دسترسی.' );
		}
		check_admin_referer( 'kk_save_tenant_overrides_action', 'kk_override_nonce' );

		$tenant_id = isset( $_POST['tenant_post_id'] ) ? absint( $_POST['tenant_post_id'] ) : 0;
		if ( $tenant_id > 0 && 'kk_tenant' === get_post_type( $tenant_id ) ) {
			if ( isset( $_POST['plan_id'] ) ) {
				update_post_meta( $tenant_id, '_kk_plan_id', sanitize_text_field( wp_unslash( $_POST['plan_id'] ) ) );
			}

			$catalog = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, KK_WP_Sync::default_feature_catalog() );
			$posted  = isset( $_POST['feat_override'] ) && is_array( $_POST['feat_override'] )
				? wp_unslash( $_POST['feat_override'] )
				: array();

			$overrides = array();
			foreach ( $catalog as $feat ) {
				$k   = $feat['key'];
				$val = isset( $posted[ $k ] ) ? sanitize_key( (string) $posted[ $k ] ) : 'inherit';
				if ( 'allow' === $val ) {
					$overrides[ $k ] = true;
				} elseif ( 'deny' === $val ) {
					$overrides[ $k ] = false;
				}
			}
			update_post_meta( $tenant_id, '_kk_feature_overrides', wp_json_encode( $overrides ) );

			$limits = array();
			if ( isset( $_POST['max_services'] ) && '' !== trim( (string) $_POST['max_services'] ) ) {
				$limits['maxServices'] = (int) $_POST['max_services'];
			}
			if ( isset( $_POST['max_gallery'] ) && '' !== trim( (string) $_POST['max_gallery'] ) ) {
				$limits['maxGalleryItems'] = (int) $_POST['max_gallery'];
			}
			if ( isset( $_POST['max_bookings'] ) && '' !== trim( (string) $_POST['max_bookings'] ) ) {
				$limits['maxMonthlyBookings'] = (int) $_POST['max_bookings'];
			}
			update_post_meta( $tenant_id, '_kk_limit_overrides', wp_json_encode( $limits ) );
		}

		wp_safe_redirect( add_query_arg( array( 'page' => 'keykhalie-core', 'tab' => 'tenants', 'saved' => '1' ), admin_url( 'admin.php' ) ) );
		exit;
	}

	public static function render_dashboard(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		KK_WP_Sync::ensure_default_options();

		$tab         = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : 'general';
		$saved       = isset( $_GET['saved'] ) && '1' === $_GET['saved'];
		$site_config = KK_WP_Sync::get_merged_site_config();
		$catalog     = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_FEATURE_CATALOG, KK_WP_Sync::default_feature_catalog() );
		$plans       = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_PLANS, KK_WP_Sync::default_plans() );
		$frontend    = (string) get_option( 'kk_frontend_url', 'https://keykhalie.ir' );

		$tabs = array(
			'general'  => 'هدر، صفحه اصلی و فوتر',
			'pages'    => 'درباره ما، تماس و سئو',
			'features' => 'امکانات سراسری و اتصال API',
			'tenants'  => 'کسب‌وکارها و دسترسی مدیران',
			'sync'     => 'وضعیت نوشته‌ها، برگه‌ها و منوها',
		);
		?>
		<div class="wrap" dir="rtl">
			<h1>مرکز کنترل کی خالیه (Headless WordPress CMS)</h1>
			<p>تمام تغییرات این بخش بلافاصله در اندپوینت <code>/wp-json/kk/v1/bootstrap</code> منتشر شده و روی سایت Next.js (<code><?php echo esc_html( $frontend ); ?></code>) اعمال می‌شوند.</p>

			<?php if ( $saved ) : ?>
				<div class="notice notice-success is-dismissible"><p>تغییرات با موفقیت ذخیره و در REST API همگام‌سازی شد.</p></div>
			<?php endif; ?>

			<h2 class="nav-tab-wrapper">
				<?php foreach ( $tabs as $t_key => $t_label ) : ?>
					<a href="<?php echo esc_url( add_query_arg( array( 'page' => 'keykhalie-core', 'tab' => $t_key ), admin_url( 'admin.php' ) ) ); ?>" class="nav-tab <?php echo $tab === $t_key ? 'nav-tab-active' : ''; ?>">
						<?php echo esc_html( $t_label ); ?>
					</a>
				<?php endforeach; ?>
			</h2>

			<?php if ( 'general' === $tab ) : ?>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin-top:20px;max-width:900px;">
					<?php wp_nonce_field( 'kk_admin_save_action', 'kk_admin_nonce' ); ?>
					<input type="hidden" name="action" value="kk_save_settings" />
					<input type="hidden" name="kk_tab" value="general" />

					<h2>تنظیمات هدر و برند</h2>
					<table class="form-table">
						<tr>
							<th>بخش اول نام برند</th>
							<td><input type="text" name="header[brandFirst]" value="<?php echo esc_attr( $site_config['header']['brandFirst'] ?? 'کی' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>بخش دوم نام برند</th>
							<td><input type="text" name="header[brandSecond]" value="<?php echo esc_attr( $site_config['header']['brandSecond'] ?? 'خالیه' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>شعار کوتاه برند (در صفحات اختصاصی)</th>
							<td><input type="text" name="header[brandTagline]" value="<?php echo esc_attr( $site_config['header']['brandTagline'] ?? '' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>دکمه اصلی هدر</th>
							<td><input type="text" name="header[primaryCtaLabel]" value="<?php echo esc_attr( $site_config['header']['primaryCtaLabel'] ?? '' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>دکمه دوم هدر (ثبت کسب‌وکار)</th>
							<td>
								<label><input type="checkbox" name="header[showSecondaryCta]" value="1" <?php checked( ! empty( $site_config['header']['showSecondaryCta'] ) ); ?> /> نمایش دکمه دوم</label><br/>
								<input type="text" name="header[secondaryCtaLabel]" value="<?php echo esc_attr( $site_config['header']['secondaryCtaLabel'] ?? 'ثبت کسب‌وکار' ); ?>" class="regular-text" style="margin-top:6px;" />
							</td>
						</tr>
						<tr>
							<th>دکمه ورود هدر</th>
							<td><input type="text" name="header[loginCtaLabel]" value="<?php echo esc_attr( $site_config['header']['loginCtaLabel'] ?? '' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>برچسب دکمه پنل پس از ورود</th>
							<td><input type="text" name="header[panelCtaLabel]" value="<?php echo esc_attr( $site_config['header']['panelCtaLabel'] ?? 'پنل کاربری' ); ?>" class="regular-text" /></td>
						</tr>
						<tr>
							<th>آدرس لوگو تصویر (اختیاری)</th>
							<td><input type="text" name="header[brandLogoImage]" value="<?php echo esc_attr( $site_config['header']['brandLogoImage'] ?? '' ); ?>" class="regular-text" dir="ltr" /></td>
						</tr>
					</table>

					<h2>متون صفحه اصلی (Hero و بخش‌ها)</h2>
					<table class="form-table">
						<tr>
							<th>تیتر خط اول</th>
							<td><input type="text" name="home[heroTitleLine1]" value="<?php echo esc_attr( $site_config['home']['heroTitleLine1'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>تیتر تاکیدی</th>
							<td><input type="text" name="home[heroTitleAccent]" value="<?php echo esc_attr( $site_config['home']['heroTitleAccent'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>زیرعنوان هیرو</th>
							<td><textarea name="home[heroSubtitle]" rows="2" class="large-text"><?php echo esc_textarea( $site_config['home']['heroSubtitle'] ?? '' ); ?></textarea></td>
						</tr>
						<tr>
							<th>عنوان بخش نقشه</th>
							<td><input type="text" name="home[mapSectionTitle]" value="<?php echo esc_attr( $site_config['home']['mapSectionTitle'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>عنوان بخش مقالات</th>
							<td><input type="text" name="home[guidesTitle]" value="<?php echo esc_attr( $site_config['home']['guidesTitle'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
					</table>

					<h2>تنظیمات فوتر</h2>
					<table class="form-table">
						<tr>
							<th>عنوان درباره ما در فوتر</th>
							<td><input type="text" name="footer[aboutHeading]" value="<?php echo esc_attr( $site_config['footer']['aboutHeading'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>توضیح درباره ما در فوتر</th>
							<td><textarea name="footer[aboutDescription]" rows="3" class="large-text"><?php echo esc_textarea( $site_config['footer']['aboutDescription'] ?? '' ); ?></textarea></td>
						</tr>
						<tr>
							<th>متن پایین فوتر (کپی‌رایت)</th>
							<td><input type="text" name="footer[bottomTagline]" value="<?php echo esc_attr( $site_config['footer']['bottomTagline'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
					</table>

					<?php submit_button( 'ذخیره تنظیمات هدر، صفحه اصلی و فوتر' ); ?>
				</form>

			<?php elseif ( 'pages' === $tab ) : ?>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin-top:20px;max-width:900px;">
					<?php wp_nonce_field( 'kk_admin_save_action', 'kk_admin_nonce' ); ?>
					<input type="hidden" name="action" value="kk_save_settings" />
					<input type="hidden" name="kk_tab" value="pages" />

					<h2>محتوای صفحه درباره ما (/about)</h2>
					<table class="form-table">
						<tr>
							<th>عنوان اصلی درباره ما</th>
							<td><input type="text" name="aboutPage[title]" value="<?php echo esc_attr( $site_config['aboutPage']['title'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>توضیح کوتاه (Lead)</th>
							<td><textarea name="aboutPage[lead]" rows="2" class="large-text"><?php echo esc_textarea( $site_config['aboutPage']['lead'] ?? '' ); ?></textarea></td>
						</tr>
						<tr>
							<th>پاراگراف‌های داستان ما (هر خط یک پاراگراف)</th>
							<td><textarea name="aboutPage[storyParagraphsText]" rows="4" class="large-text"><?php echo esc_textarea( implode( "\n", $site_config['aboutPage']['storyParagraphs'] ?? array() ) ); ?></textarea></td>
						</tr>
					</table>

					<h2>محتوای صفحه تماس با ما (/contact)</h2>
					<table class="form-table">
						<tr>
							<th>عنوان تماس با ما</th>
							<td><input type="text" name="contactPage[title]" value="<?php echo esc_attr( $site_config['contactPage']['title'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>نشانی دفتر</th>
							<td><input type="text" name="contactPage[officeAddress]" value="<?php echo esc_attr( $site_config['contactPage']['officeAddress'] ?? '' ); ?>" class="large-text" /></td>
						</tr>
						<tr>
							<th>ساعات پاسخ‌گویی</th>
							<td><input type="text" name="contactPage[workingHoursText]" value="<?php echo esc_attr( $site_config['contactPage']['workingHoursText'] ?? '' ); ?>" class="regular-text" /></td>
						</tr>
					</table>

					<h2>سئو صفحات اصلی (Title &amp; Meta Description)</h2>
					<?php foreach ( ( $site_config['pageMeta'] ?? array() ) as $slug => $meta ) : ?>
						<h3>مسیر: <code>/<?php echo 'home' === $slug ? '' : esc_html( $slug ); ?></code></h3>
						<table class="form-table">
							<tr>
								<th>عنوان سئو</th>
								<td><input type="text" name="pageMeta[<?php echo esc_attr( $slug ); ?>][seoTitle]" value="<?php echo esc_attr( $meta['seoTitle'] ?? '' ); ?>" class="large-text" /></td>
							</tr>
							<tr>
								<th>توضیحات متا</th>
								<td><textarea name="pageMeta[<?php echo esc_attr( $slug ); ?>][metaDescription]" rows="2" class="large-text"><?php echo esc_textarea( $meta['metaDescription'] ?? '' ); ?></textarea></td>
							</tr>
						</table>
					<?php endforeach; ?>

					<?php submit_button( 'ذخیره متون صفحات و سئو' ); ?>
				</form>

			<?php elseif ( 'features' === $tab ) : ?>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin-top:20px;max-width:900px;">
					<?php wp_nonce_field( 'kk_admin_save_action', 'kk_admin_nonce' ); ?>
					<input type="hidden" name="action" value="kk_save_settings" />
					<input type="hidden" name="kk_tab" value="features" />

					<h2>اتصال فرانت‌اند Next.js</h2>
					<table class="form-table">
						<tr>
							<th>نشانی فرانت‌اند مجاز (CORS Origin)</th>
							<td><input type="url" name="kk_frontend_url" value="<?php echo esc_attr( $frontend ); ?>" class="regular-text" dir="ltr" /></td>
						</tr>
						<tr>
							<th>وضعیت کلید امنیتی سرور به سرور</th>
							<td>
								<?php if ( defined( 'KK_INTERNAL_API_SECRET' ) && strlen( (string) KK_INTERNAL_API_SECRET ) >= 24 ) : ?>
									<span style="color:#047857;font-weight:bold;">تنظیم‌شده در wp-config.php (امن)</span>
								<?php else : ?>
									<span style="color:#b91c1c;font-weight:bold;">تنظیم نشده — مقدار <code>define('KK_INTERNAL_API_SECRET', '...');</code> را در wp-config.php قرار دهید.</span>
								<?php endif; ?>
							</td>
						</tr>
					</table>

					<h2>کلید سراسری قابلیت‌های پلتفرم (Global Feature Switch)</h2>
					<table class="widefat striped">
						<thead>
							<tr>
								<th>فعال</th>
								<th>کلید</th>
								<th>نام قابلیت</th>
								<th>توضیحات</th>
							</tr>
						</thead>
						<tbody>
							<?php foreach ( $catalog as $feat ) : ?>
								<tr>
									<td><input type="checkbox" name="feature_enabled[]" value="<?php echo esc_attr( $feat['key'] ); ?>" <?php checked( ! empty( $feat['globallyEnabled'] ) ); ?> /></td>
									<td><code><?php echo esc_html( $feat['key'] ); ?></code></td>
									<td><?php echo esc_html( $feat['name'] ); ?></td>
									<td><?php echo esc_html( $feat['description'] ); ?></td>
								</tr>
							<?php endforeach; ?>
						</tbody>
					</table>

					<?php submit_button( 'ذخیره وضعیت امکانات و اتصال' ); ?>
				</form>

			<?php elseif ( 'tenants' === $tab ) : ?>
				<div style="margin-top:20px;max-width:1050px;">
					<h2>مدیریت کسب‌وکارها و کم/زیاد کردن قابلیت‌های هر مدیر</h2>
					<p>می‌توانید برای هر کسب‌وکار پلن را تغییر دهید یا دقیقاً هر قابلیت را به‌صورت اختصاصی برای همان مدیر فعال یا غیرفعال کنید.</p>
					<?php
					$tenant_posts = get_posts(
						array(
							'post_type'      => 'kk_tenant',
							'post_status'    => 'publish',
							'posts_per_page' => 50,
						)
					);
					if ( empty( $tenant_posts ) ) :
						?>
						<p>هنوز کسب‌وکاری در وردپرس ثبت نشده است. از زیرمنوی «کسب‌وکارها ← افزودن» یا از طریق ثبت نام روی سایت می‌توانید کسب‌وکار اضافه کنید.</p>
					<?php else : ?>
						<?php foreach ( $tenant_posts as $tp ) : ?>
							<?php $t = KK_WP_Sync::serialize_tenant( $tp ); ?>
							<?php $f_over = json_decode( (string) get_post_meta( $tp->ID, '_kk_feature_overrides', true ), true ); ?>
							<?php $l_over = json_decode( (string) get_post_meta( $tp->ID, '_kk_limit_overrides', true ), true ); ?>
							<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-bottom:16px;">
								<?php wp_nonce_field( 'kk_save_tenant_overrides_action', 'kk_override_nonce' ); ?>
								<input type="hidden" name="action" value="kk_save_tenant_overrides" />
								<input type="hidden" name="tenant_post_id" value="<?php echo esc_attr( (string) $tp->ID ); ?>" />
								<h3><?php echo esc_html( $t['name'] ); ?> (<code><?php echo esc_html( $t['slug'] ); ?>.keykhalie.ir</code>)</h3>

								<p>
									<label><strong>پلن اشتراک:</strong>
										<select name="plan_id">
											<?php foreach ( $plans as $pl ) : ?>
												<option value="<?php echo esc_attr( $pl['id'] ); ?>" <?php selected( $t['planId'], $pl['id'] ); ?>><?php echo esc_html( $pl['name'] ); ?></option>
											<?php endforeach; ?>
										</select>
									</label>
									&nbsp;&nbsp;
									<label>سقف خدمات اختصاصی: <input type="number" name="max_services" value="<?php echo esc_attr( isset( $l_over['maxServices'] ) ? (string) $l_over['maxServices'] : '' ); ?>" style="width:80px;" placeholder="پیش‌فرض پلن" /></label>
									&nbsp;&nbsp;
									<label>سقف گالری: <input type="number" name="max_gallery" value="<?php echo esc_attr( isset( $l_over['maxGalleryItems'] ) ? (string) $l_over['maxGalleryItems'] : '' ); ?>" style="width:80px;" placeholder="پیش‌فرض پلن" /></label>
									&nbsp;&nbsp;
									<label>سقف نوبت ماهانه: <input type="number" name="max_bookings" value="<?php echo esc_attr( isset( $l_over['maxMonthlyBookings'] ) ? (string) $l_over['maxMonthlyBookings'] : '' ); ?>" style="width:90px;" placeholder="پیش‌فرض پلن" /></label>
								</p>

								<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin-top:10px;">
									<?php foreach ( $catalog as $feat ) : ?>
										<?php
										$fk  = $feat['key'];
										$cur = 'inherit';
										if ( is_array( $f_over ) && array_key_exists( $fk, $f_over ) ) {
											$cur = $f_over[ $fk ] ? 'allow' : 'deny';
										}
										?>
										<div style="border:1px solid #e2e8f0;padding:8px;border-radius:6px;">
											<div style="font-weight:600;margin-bottom:4px;"><?php echo esc_html( $feat['name'] ); ?></div>
											<select name="feat_override[<?php echo esc_attr( $fk ); ?>]" style="width:100%;">
												<option value="inherit" <?php selected( $cur, 'inherit' ); ?>>تابع پلن</option>
												<option value="allow" <?php selected( $cur, 'allow' ); ?>>فعال اختصاصی</option>
												<option value="deny" <?php selected( $cur, 'deny' ); ?>>غیرفعال اختصاصی</option>
											</select>
										</div>
									<?php endforeach; ?>
								</div>
								<?php submit_button( 'ذخیره دسترسی این کسب‌وکار', 'secondary', 'submit', false, array( 'style' => 'margin-top:12px;' ) ); ?>
							</form>
						<?php endforeach; ?>
					<?php endif; ?>
				</div>

			<?php elseif ( 'sync' === $tab ) : ?>
				<div style="margin-top:20px;max-width:900px;">
					<h2>وضعیت همگام‌سازی خودکار وردپرس با سایت کی خالیه</h2>
					<table class="widefat striped">
						<tbody>
							<tr>
								<th>نوشته‌های منتشرشده (کروسل مقالات)</th>
								<td><?php echo esc_html( (string) count( KK_WP_Sync::get_wp_articles() ) ); ?> مقاله فعال</td>
								<td><a href="<?php echo esc_url( admin_url( 'edit.php' ) ); ?>" class="button">مدیریت نوشته‌ها</a></td>
							</tr>
							<tr>
								<th>برگه‌های منتشرشده (<code>/page/:slug</code>)</th>
								<td><?php echo esc_html( (string) count( KK_WP_Sync::get_wp_custom_pages() ) ); ?> برگه اختصاصی</td>
								<td><a href="<?php echo esc_url( admin_url( 'edit.php?post_type=page' ) ); ?>" class="button">مدیریت برگه‌ها</a></td>
							</tr>
							<tr>
								<th>فهرست هدر (<code>kk_primary_header</code>)</th>
								<td><?php echo esc_html( (string) count( KK_WP_Sync::get_nav_menu() ) ); ?> آیتم منو</td>
								<td><a href="<?php echo esc_url( admin_url( 'nav-menus.php' ) ); ?>" class="button">مدیریت فهرست‌ها</a></td>
							</tr>
							<tr>
								<th>اندپوینت کامل REST Bootstrap</th>
								<td colspan="2"><code><?php echo esc_html( rest_url( 'kk/v1/bootstrap' ) ); ?></code></td>
							</tr>
						</tbody>
					</table>
				</div>
			<?php endif; ?>
		</div>
		<?php
	}
}
