<?php
/**
 * Registers KeyKhalie Custom Post Types, Navigation Menu Location, and Meta Boxes
 * so standard WordPress Posts, Pages, and Menus synchronize directly with the frontend.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_CPTs {

	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'register_post_types' ) );
		add_action( 'init', array( __CLASS__, 'register_menus' ) );
		add_action( 'add_meta_boxes', array( __CLASS__, 'register_meta_boxes' ) );
		add_action( 'save_post', array( __CLASS__, 'save_meta_boxes' ), 10, 2 );
	}

	public static function register_menus(): void {
		register_nav_menus(
			array(
				'kk_primary_header' => 'منوی اصلی هدر کی خالیه',
			)
		);
	}

	public static function register_post_types(): void {
		$cpts = array(
			'kk_tenant'      => array(
				'label'     => 'کسب‌وکارها',
				'singular'  => 'کسب‌وکار',
				'menu_icon' => 'dashicons-store',
				'supports'  => array( 'title', 'editor', 'thumbnail', 'author' ),
			),
			'kk_service'     => array(
				'label'     => 'خدمات کسب‌وکارها',
				'singular'  => 'خدمت',
				'menu_icon' => 'dashicons-clipboard',
				'supports'  => array( 'title', 'editor' ),
			),
			'kk_resource'    => array(
				'label'     => 'منابع و پرسنل رزرو',
				'singular'  => 'منبع رزرو',
				'menu_icon' => 'dashicons-groups',
				'supports'  => array( 'title' ),
			),
			'kk_gallery'     => array(
				'label'     => 'گالری نمونه‌کارها',
				'singular'  => 'نمونه‌کار',
				'menu_icon' => 'dashicons-format-gallery',
				'supports'  => array( 'title', 'thumbnail' ),
			),
			'kk_appointment' => array(
				'label'     => 'نوبت‌ها',
				'singular'  => 'نوبت',
				'menu_icon' => 'dashicons-calendar-alt',
				'supports'  => array( 'title' ),
			),
			'kk_ticket'      => array(
				'label'     => 'تیکت‌های مدیران',
				'singular'  => 'تیکت',
				'menu_icon' => 'dashicons-tickets-alt',
				'supports'  => array( 'title' ),
			),
			'kk_review'      => array(
				'label'     => 'نظرات مشتریان',
				'singular'  => 'نظر',
				'menu_icon' => 'dashicons-star-filled',
				'supports'  => array( 'title', 'editor' ),
			),
			'kk_waitlist'    => array(
				'label'     => 'لیست انتظار',
				'singular'  => 'درخواست انتظار',
				'menu_icon' => 'dashicons-clock',
				'supports'  => array( 'title' ),
			),
			'kk_contact_msg' => array(
				'label'     => 'پیام‌های تماس با ما',
				'singular'  => 'پیام تماس',
				'menu_icon' => 'dashicons-email-alt',
				'supports'  => array( 'title', 'editor' ),
			),
		);

		foreach ( $cpts as $slug => $cfg ) {
			register_post_type(
				$slug,
				array(
					'labels'              => array(
						'name'          => $cfg['label'],
						'singular_name' => $cfg['singular'],
					),
					'public'              => false,
					'show_ui'             => true,
					'show_in_menu'        => 'keykhalie-core',
					'show_in_rest'        => false, // Exposed via strictly-guarded /kk/v1/* endpoints
					'capability_type'     => 'post',
					'map_meta_cap'        => true,
					'supports'            => $cfg['supports'],
					'has_archive'         => false,
					'rewrite'             => false,
					'exclude_from_search' => true,
				)
			);
		}
	}

	/**
	 * Add KeyKhalie metadata fields to standard WordPress Posts & Pages and Tenant CPTs.
	 */
	public static function register_meta_boxes(): void {
		add_meta_box(
			'kk_post_article_meta',
			'تنظیمات مقاله در سایت کی خالیه',
			array( __CLASS__, 'render_post_meta_box' ),
			'post',
			'side',
			'high'
		);

		add_meta_box(
			'kk_page_seo_meta',
			'تنظیمات نمایش برگه در فرانت کی خالیه (/page/:slug)',
			array( __CLASS__, 'render_page_meta_box' ),
			'page',
			'side',
			'high'
		);

		add_meta_box(
			'kk_tenant_profile_meta',
			'مشخصات پروفایل، پلن و دسترسی اختصاصی مدیر (JSON)',
			array( __CLASS__, 'render_tenant_meta_box' ),
			'kk_tenant',
			'normal',
			'high'
		);
	}

	public static function render_post_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'kk_save_post_meta', 'kk_post_meta_nonce' );
		$read_time = (string) get_post_meta( $post->ID, '_kk_read_time', true );
		$enabled   = get_post_meta( $post->ID, '_kk_article_enabled', true );
		$is_active = '' === $enabled || '1' === $enabled;
		?>
		<p>
			<label for="kk_read_time"><strong>زمان مطالعه (مثلاً: ۳ دقیقه):</strong></label>
			<input type="text" id="kk_read_time" name="kk_read_time" value="<?php echo esc_attr( $read_time ?: '۳ دقیقه' ); ?>" class="widefat" />
		</p>
		<p>
			<label>
				<input type="checkbox" name="kk_article_enabled" value="1" <?php checked( $is_active ); ?> />
				نمایش در کروسل مقالات کی خالیه
			</label>
		</p>
		<p class="description">تصویر شاخص نوشته به‌صورت خودکار در کروسل نمایش داده می‌شود؛ در صورت نبود تصویر، تصویر پیش‌فرض سایت جایگزین می‌شود.</p>
		<?php
	}

	public static function render_page_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'kk_save_page_meta', 'kk_page_meta_nonce' );
		$subtitle       = (string) get_post_meta( $post->ID, '_kk_subtitle', true );
		$meta_desc      = (string) get_post_meta( $post->ID, '_kk_meta_description', true );
		$show_in_header = '1' === (string) get_post_meta( $post->ID, '_kk_show_in_header', true );
		?>
		<p>
			<label for="kk_subtitle"><strong>زیرعنوان برگه:</strong></label>
			<input type="text" id="kk_subtitle" name="kk_subtitle" value="<?php echo esc_attr( $subtitle ); ?>" class="widefat" />
		</p>
		<p>
			<label for="kk_meta_description"><strong>توضیحات متا سئو:</strong></label>
			<textarea id="kk_meta_description" name="kk_meta_description" rows="3" class="widefat"><?php echo esc_textarea( $meta_desc ); ?></textarea>
		</p>
		<p>
			<label>
				<input type="checkbox" name="kk_show_in_header" value="1" <?php checked( $show_in_header ); ?> />
				افزودن خودکار لینک برگه در هدر سایت
			</label>
		</p>
		<p class="description">نشانی سئو: <code>/page/<?php echo esc_html( $post->post_name ?: 'slug' ); ?></code></p>
		<?php
	}

	public static function render_tenant_meta_box( WP_Post $post ): void {
		wp_nonce_field( 'kk_save_tenant_meta', 'kk_tenant_meta_nonce' );
		$slug      = (string) get_post_meta( $post->ID, '_kk_slug', true ) ?: $post->post_name;
		$plan_id   = (string) get_post_meta( $post->ID, '_kk_plan_id', true ) ?: 'free';
		$cat_id    = (string) get_post_meta( $post->ID, '_kk_category_id', true ) ?: 'cat-barber';
		$city      = (string) get_post_meta( $post->ID, '_kk_city', true );
		$phone     = (string) get_post_meta( $post->ID, '_kk_phone', true );
		$is_active = '0' !== (string) get_post_meta( $post->ID, '_kk_is_active', true );
		?>
		<table class="form-table">
			<tr>
				<th><label for="kk_slug">نامک / ساب‌دامین اختصاصی</label></th>
				<td><input type="text" id="kk_slug" name="kk_slug" value="<?php echo esc_attr( $slug ); ?>" class="regular-text" dir="ltr" /></td>
			</tr>
			<tr>
				<th><label for="kk_plan_id">شناسه پلن اشتراک</label></th>
				<td><input type="text" id="kk_plan_id" name="kk_plan_id" value="<?php echo esc_attr( $plan_id ); ?>" class="regular-text" dir="ltr" /></td>
			</tr>
			<tr>
				<th><label for="kk_category_id">شناسه صنف</label></th>
				<td><input type="text" id="kk_category_id" name="kk_category_id" value="<?php echo esc_attr( $cat_id ); ?>" class="regular-text" dir="ltr" /></td>
			</tr>
			<tr>
				<th><label for="kk_city">شهر</label></th>
				<td><input type="text" id="kk_city" name="kk_city" value="<?php echo esc_attr( $city ); ?>" class="regular-text" /></td>
			</tr>
			<tr>
				<th><label for="kk_phone">تلفن</label></th>
				<td><input type="text" id="kk_phone" name="kk_phone" value="<?php echo esc_attr( $phone ); ?>" class="regular-text" dir="ltr" /></td>
			</tr>
			<tr>
				<th>وضعیت نمایش عمومی</th>
				<td>
					<label>
						<input type="checkbox" name="kk_is_active" value="1" <?php checked( $is_active ); ?> />
						کسب‌وکار فعال است
					</label>
				</td>
			</tr>
		</table>
		<p class="description">برای کنترل دقیق امکانات هر مدیر (<code>featureOverrides</code> و <code>limitOverrides</code>) و رنگ‌بندی صفحه، از منوی «کی خالیه ← کسب‌وکارها و دسترسی مدیران» استفاده کنید.</p>
		<?php
	}

	public static function save_meta_boxes( int $post_id, WP_Post $post ): void {
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		if ( 'post' === $post->post_type && isset( $_POST['kk_post_meta_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['kk_post_meta_nonce'] ) ), 'kk_save_post_meta' ) ) {
			$read_time = isset( $_POST['kk_read_time'] ) ? sanitize_text_field( wp_unslash( $_POST['kk_read_time'] ) ) : '۳ دقیقه';
			$enabled   = isset( $_POST['kk_article_enabled'] ) ? '1' : '0';
			update_post_meta( $post_id, '_kk_read_time', $read_time );
			update_post_meta( $post_id, '_kk_article_enabled', $enabled );
		}

		if ( 'page' === $post->post_type && isset( $_POST['kk_page_meta_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['kk_page_meta_nonce'] ) ), 'kk_save_page_meta' ) ) {
			$subtitle  = isset( $_POST['kk_subtitle'] ) ? sanitize_text_field( wp_unslash( $_POST['kk_subtitle'] ) ) : '';
			$meta_desc = isset( $_POST['kk_meta_description'] ) ? sanitize_textarea_field( wp_unslash( $_POST['kk_meta_description'] ) ) : '';
			$in_header = isset( $_POST['kk_show_in_header'] ) ? '1' : '0';
			update_post_meta( $post_id, '_kk_subtitle', $subtitle );
			update_post_meta( $post_id, '_kk_meta_description', $meta_desc );
			update_post_meta( $post_id, '_kk_show_in_header', $in_header );
		}

		if ( 'kk_tenant' === $post->post_type && isset( $_POST['kk_tenant_meta_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['kk_tenant_meta_nonce'] ) ), 'kk_save_tenant_meta' ) ) {
			if ( isset( $_POST['kk_slug'] ) ) {
				update_post_meta( $post_id, '_kk_slug', sanitize_title( wp_unslash( $_POST['kk_slug'] ) ) );
			}
			if ( isset( $_POST['kk_plan_id'] ) ) {
				update_post_meta( $post_id, '_kk_plan_id', sanitize_text_field( wp_unslash( $_POST['kk_plan_id'] ) ) );
			}
			if ( isset( $_POST['kk_category_id'] ) ) {
				update_post_meta( $post_id, '_kk_category_id', sanitize_text_field( wp_unslash( $_POST['kk_category_id'] ) ) );
			}
			if ( isset( $_POST['kk_city'] ) ) {
				update_post_meta( $post_id, '_kk_city', sanitize_text_field( wp_unslash( $_POST['kk_city'] ) ) );
			}
			if ( isset( $_POST['kk_phone'] ) ) {
				update_post_meta( $post_id, '_kk_phone', sanitize_text_field( wp_unslash( $_POST['kk_phone'] ) ) );
			}
			update_post_meta( $post_id, '_kk_is_active', isset( $_POST['kk_is_active'] ) ? '1' : '0' );
		}
	}
}
