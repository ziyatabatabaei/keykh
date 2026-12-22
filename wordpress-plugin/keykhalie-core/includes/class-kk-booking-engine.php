<?php
/**
 * Server-side Resource-Based Booking Engine with MySQL Transactional Row-Locking.
 * Enforces holidayDates, WorkingDay break intervals, bufferMinutes, resource capacity,
 * and monthly subscription quotas atomically.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class KK_Booking_Engine {

	public static function time_to_minutes( string $hhmm ): int {
		$parts = explode( ':', $hhmm );
		if ( 2 !== count( $parts ) ) {
			return 0;
		}
		return ( (int) $parts[0] * 60 ) + (int) $parts[1];
	}

	public static function minutes_to_time( int $minutes ): string {
		$h = str_pad( (string) floor( $minutes / 60 ), 2, '0', STR_PAD_LEFT );
		$m = str_pad( (string) ( $minutes % 60 ), 2, '0', STR_PAD_LEFT );
		return $h . ':' . $m;
	}

	/**
	 * Convert ISO YYYY-MM-DD date to Iran week index (0=Saturday .. 6=Friday).
	 */
	public static function get_iran_day_index( string $date_iso ): int {
		$ts = strtotime( $date_iso . ' 12:00:00' );
		if ( false === $ts ) {
			return 0;
		}
		$js_day = (int) gmdate( 'w', $ts ); // 0=Sun..6=Sat
		return 6 === $js_day ? 0 : ( $js_day + 1 );
	}

	/**
	 * Resolve active booking resources for a tenant from kk_resources table.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	public static function get_tenant_resources( string $tenant_id ): array {
		global $wpdb;
		$table = $wpdb->prefix . 'kk_resources';

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, tenant_id, name, kind, capacity, specialty, is_active FROM {$table} WHERE tenant_id = %s AND is_active = 1 ORDER BY id ASC",
				$tenant_id
			),
			ARRAY_A
		);

		if ( empty( $rows ) ) {
			return array(
				array(
					'id'        => 'default',
					'tenantId'  => $tenant_id,
					'name'      => 'پذیرش استاندارد',
					'kind'      => 'staff',
					'capacity'  => 1,
					'isActive'  => true,
				),
			);
		}

		$out = array();
		foreach ( $rows as $row ) {
			$out[] = array(
				'id'        => 'res-' . $row['id'],
				'rawId'     => (int) $row['id'],
				'tenantId'  => $row['tenant_id'],
				'name'      => sanitize_text_field( $row['name'] ),
				'kind'      => sanitize_key( $row['kind'] ),
				'capacity'  => max( 1, (int) $row['capacity'] ),
				'specialty' => sanitize_text_field( (string) ( $row['specialty'] ?? '' ) ),
				'isActive'  => (bool) $row['is_active'],
			);
		}
		return $out;
	}

	/**
	 * Validate working hours, holidays, and daily break rules for a booking window.
	 *
	 * @return WP_Error|true
	 */
	public static function validate_schedule_rules( array $tenant_data, string $date_iso, int $start_mins, int $end_mins ) {
		$holidays = isset( $tenant_data['holidayDates'] ) && is_array( $tenant_data['holidayDates'] )
			? $tenant_data['holidayDates']
			: array();
		if ( in_array( $date_iso, $holidays, true ) ) {
			return new WP_Error( 'kk_holiday_closed', 'کسب‌وکار در این تاریخ تعطیل است.', array( 'status' => 422 ) );
		}

		$day_idx      = self::get_iran_day_index( $date_iso );
		$working_days = isset( $tenant_data['workingDays'] ) && is_array( $tenant_data['workingDays'] )
			? $tenant_data['workingDays']
			: KK_WP_Sync::default_working_days();

		$matched_day = null;
		foreach ( $working_days as $wd ) {
			if ( isset( $wd['dayIndex'] ) && (int) $wd['dayIndex'] === $day_idx ) {
				$matched_day = $wd;
				break;
			}
		}

		if ( ! $matched_day || empty( $matched_day['isOpen'] ) ) {
			return new WP_Error( 'kk_day_closed', 'کسب‌وکار در این روز هفته فعال نیست.', array( 'status' => 422 ) );
		}

		$open_mins  = self::time_to_minutes( (string) ( $matched_day['startTime'] ?? '09:00' ) );
		$close_mins = self::time_to_minutes( (string) ( $matched_day['endTime'] ?? '20:00' ) );

		if ( $start_mins < $open_mins || $end_mins > $close_mins ) {
			return new WP_Error( 'kk_outside_hours', 'ساعت انتخابی خارج از ساعات کاری کسب‌وکار است.', array( 'status' => 422 ) );
		}

		if ( ! empty( $matched_day['breakStart'] ) && ! empty( $matched_day['breakEnd'] ) ) {
			$brk_start = self::time_to_minutes( (string) $matched_day['breakStart'] );
			$brk_end   = self::time_to_minutes( (string) $matched_day['breakEnd'] );
			if ( $brk_start < $brk_end && $start_mins < $brk_end && $end_mins > $brk_start ) {
				return new WP_Error( 'kk_break_window', 'ساعت انتخابی با زمان استراحت بین روز تداخل دارد.', array( 'status' => 422 ) );
			}
		}

		return true;
	}

	/**
	 * Atomic booking creation using START TRANSACTION + SELECT ... FOR UPDATE.
	 */
	public static function create_booking( array $params ) {
		global $wpdb;

		$tenant_id      = sanitize_text_field( (string) ( $params['tenantId'] ?? '' ) );
		$service_id     = sanitize_text_field( (string) ( $params['serviceId'] ?? '' ) );
		$service_name   = sanitize_text_field( (string) ( $params['serviceName'] ?? 'خدمت' ) );
		$requested_res  = sanitize_text_field( (string) ( $params['resourceId'] ?? '' ) );
		$customer_id    = sanitize_text_field( (string) ( $params['customerId'] ?? '' ) );
		$customer_name  = sanitize_text_field( (string) ( $params['customerName'] ?? '' ) );
		$customer_phone = sanitize_text_field( (string) ( $params['customerPhone'] ?? '' ) );
		$date_iso       = sanitize_text_field( (string) ( $params['date'] ?? '' ) );
		$start_time     = sanitize_text_field( (string) ( $params['startTime'] ?? '' ) );
		$duration       = max( 5, absint( $params['durationMinutes'] ?? 30 ) );
		$price          = absint( $params['price'] ?? 0 );
		$note           = sanitize_textarea_field( (string) ( $params['note'] ?? '' ) );
		$payment_verified = ! empty( $params['paymentVerified'] );

		if ( '' === $tenant_id || '' === $customer_name || '' === $customer_phone || ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date_iso ) || ! preg_match( '/^\d{2}:\d{2}$/', $start_time ) ) {
			return new WP_Error( 'kk_validation', 'لطفاً اطلاعات نوبت (تاریخ، ساعت، نام و شماره تماس) را کامل وارد کنید.', array( 'status' => 422 ) );
		}

		$tenant_post_id = self::resolve_tenant_post_id( $tenant_id );
		if ( $tenant_post_id <= 0 ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$tenant_data = KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) );
		if ( empty( $tenant_data['isActive'] ) ) {
			return new WP_Error( 'kk_tenant_inactive', 'این کسب‌وکار در حال حاضر غیرفعال است.', array( 'status' => 403 ) );
		}

		// Authoritative server-side service lookup prevents client tampering with price or duration.
		if ( '' !== $service_id ) {
			$svc_post_id = absint( str_replace( 'wp-service-', '', $service_id ) );
			if ( $svc_post_id <= 0 || 'kk_service' !== get_post_type( $svc_post_id ) ) {
				return new WP_Error( 'kk_service_not_found', 'خدمت انتخاب‌شده معتبر نیست.', array( 'status' => 404 ) );
			}
			$svc_tenant_id = (string) get_post_meta( $svc_post_id, '_kk_tenant_id', true );
			if ( $svc_tenant_id !== $tenant_data['id'] ) {
				return new WP_Error( 'kk_service_mismatch', 'خدمت انتخاب‌شده متعلق به این کسب‌وکار نیست.', array( 'status' => 422 ) );
			}
			if ( '0' === (string) get_post_meta( $svc_post_id, '_kk_is_active', true ) ) {
				return new WP_Error( 'kk_service_inactive', 'این خدمت در حال حاضر فعال نیست.', array( 'status' => 422 ) );
			}
			$service_name = sanitize_text_field( get_the_title( $svc_post_id ) );
			$duration     = max( 5, absint( get_post_meta( $svc_post_id, '_kk_duration_minutes', true ) ?: 30 ) );
			$price        = absint( get_post_meta( $svc_post_id, '_kk_price', true ) );
		} else {
			$price = 0;
		}

		$start_mins = self::time_to_minutes( $start_time );
		$end_mins   = $start_mins + $duration;
		$end_time   = self::minutes_to_time( $end_mins );
		$buffer     = max( 0, (int) ( $tenant_data['bufferMinutes'] ?? 0 ) );

		$schedule_check = self::validate_schedule_rules( $tenant_data, $date_iso, $start_mins, $end_mins );
		if ( is_wp_error( $schedule_check ) ) {
			return $schedule_check;
		}

		$tbl_bookings = $wpdb->prefix . 'kk_bookings';
		$month_prefix = substr( $date_iso, 0, 7 ) . '%';

		// Check monthly booking limit according to plan + limitOverrides.
		$max_monthly = self::resolve_monthly_booking_limit( $tenant_data );
		if ( $max_monthly >= 0 ) {
			$month_count = (int) $wpdb->get_var(
				$wpdb->prepare(
					"SELECT COUNT(*) FROM {$tbl_bookings} WHERE tenant_id = %s AND status != 'cancelled' AND booking_date LIKE %s",
					$tenant_data['id'],
					$month_prefix
				)
			);
			if ( $month_count >= $max_monthly ) {
				return new WP_Error( 'kk_plan_limit', 'سقف نوبت ماهانه این کسب‌وکار تکمیل شده است.', array( 'status' => 409 ) );
			}
		}

		$resources = self::get_tenant_resources( $tenant_data['id'] );

		// Transactionally lock existing rows for this tenant & date to avoid concurrent double-booking.
		$wpdb->query( 'START TRANSACTION' );

		$existing = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, resource_id, start_time, end_time FROM {$tbl_bookings} WHERE tenant_id = %s AND booking_date = %s AND status IN ('confirmed','pending') FOR UPDATE",
				$tenant_data['id'],
				$date_iso
			),
			ARRAY_A
		);

		$selected_res = self::pick_available_resource( $resources, $existing, $requested_res, $start_mins, $end_mins, $buffer );
		if ( is_wp_error( $selected_res ) ) {
			$wpdb->query( 'ROLLBACK' );
			return $selected_res;
		}

		$tracking_code = KK_Security::generate_code( 'KK-', 5 );
		$now_mysql     = current_time( 'mysql', true );
		// Only mark as paid when verified by a server-side payment gateway callback.
		$pay_status    = $payment_verified ? 'paid' : ( $price > 0 ? 'pending' : 'not_required' );

		$inserted = $wpdb->insert(
			$tbl_bookings,
			array(
				'post_id'          => 0,
				'tracking_code'    => $tracking_code,
				'tenant_id'        => $tenant_data['id'],
				'service_id'       => $service_id,
				'service_name'     => $service_name,
				'resource_id'      => $selected_res['id'],
				'resource_name'    => $selected_res['name'],
				'customer_id'      => $customer_id,
				'customer_name'    => $customer_name,
				'customer_phone'   => $customer_phone,
				'booking_date'     => $date_iso,
				'start_time'       => $start_time,
				'end_time'         => $end_time,
				'duration_minutes' => $duration,
				'price'            => $price,
				'status'           => 'confirmed',
				'payment_status'   => $pay_status,
				'note'             => $note,
				'created_at'       => $now_mysql,
				'updated_at'       => $now_mysql,
			),
			array( '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%d', '%d', '%s', '%s', '%s', '%s', '%s' )
		);

		if ( false === $inserted ) {
			$wpdb->query( 'ROLLBACK' );
			return new WP_Error( 'kk_db_error', 'خطا در ذخیره‌سازی نوبت در پایگاه داده.', array( 'status' => 500 ) );
		}

		$booking_row_id = (int) $wpdb->insert_id;
		$wpdb->query( 'COMMIT' );

		$post_id = wp_insert_post(
			array(
				'post_type'   => 'kk_appointment',
				'post_status' => 'publish',
				'post_title'  => $tracking_code . ' - ' . $customer_name . ' (' . $date_iso . ' ' . $start_time . ')',
			),
			true
		);
		if ( ! is_wp_error( $post_id ) ) {
			$wpdb->update(
				$tbl_bookings,
				array( 'post_id' => $post_id ),
				array( 'id' => $booking_row_id ),
				array( '%d' ),
				array( '%d' )
			);
			update_post_meta( $post_id, '_kk_tracking_code', $tracking_code );
			update_post_meta( $post_id, '_kk_tenant_id', $tenant_data['id'] );
			update_post_meta( $post_id, '_kk_resource_id', $selected_res['id'] );
			update_post_meta( $post_id, '_kk_resource_name', $selected_res['name'] );
			update_post_meta( $post_id, '_kk_date', $date_iso );
			update_post_meta( $post_id, '_kk_start_time', $start_time );
			update_post_meta( $post_id, '_kk_end_time', $end_time );
			update_post_meta( $post_id, '_kk_status', 'confirmed' );
		}

		return array(
			'id'              => 'wp-appt-' . $booking_row_id,
			'trackingCode'    => $tracking_code,
			'tenantId'        => $tenant_data['id'],
			'serviceId'       => $service_id,
			'serviceName'     => $service_name,
			'resourceId'      => $selected_res['id'],
			'resourceName'    => $selected_res['name'],
			'staffName'       => $selected_res['name'],
			'customerId'      => $customer_id,
			'customerName'    => $customer_name,
			'customerPhone'   => $customer_phone,
			'date'            => $date_iso,
			'startTime'       => $start_time,
			'endTime'         => $end_time,
			'durationMinutes' => $duration,
			'price'           => $price,
			'status'          => 'confirmed',
			'paymentStatus'   => $pay_status,
			'createdAt'       => gmdate( 'c' ),
		);
	}

	/**
	 * Transactional reschedule with same overlap + schedule checks.
	 */
	public static function reschedule_booking( int $booking_row_id, string $date_iso, string $start_time, string $requested_res = '' ) {
		global $wpdb;
		$tbl_bookings = $wpdb->prefix . 'kk_bookings';

		if ( ! preg_match( '/^\d{4}-\d{2}-\d{2}$/', $date_iso ) || ! preg_match( '/^\d{2}:\d{2}$/', $start_time ) ) {
			return new WP_Error( 'kk_validation', 'فرمت تاریخ یا ساعت جدید معتبر نیست.', array( 'status' => 422 ) );
		}

		$row = $wpdb->get_row(
			$wpdb->prepare( "SELECT * FROM {$tbl_bookings} WHERE id = %d", $booking_row_id ),
			ARRAY_A
		);
		if ( ! $row ) {
			return new WP_Error( 'kk_not_found', 'نوبت یافت نشد.', array( 'status' => 404 ) );
		}

		$tenant_post_id = self::resolve_tenant_post_id( (string) $row['tenant_id'] );
		if ( $tenant_post_id <= 0 ) {
			return new WP_Error( 'kk_tenant_not_found', 'کسب‌وکار یافت نشد.', array( 'status' => 404 ) );
		}
		$tenant_data = KK_WP_Sync::serialize_tenant( get_post( $tenant_post_id ) );
		$duration    = max( 5, (int) $row['duration_minutes'] );
		$start_mins  = self::time_to_minutes( $start_time );
		$end_mins    = $start_mins + $duration;
		$end_time    = self::minutes_to_time( $end_mins );
		$buffer      = max( 0, (int) ( $tenant_data['bufferMinutes'] ?? 0 ) );

		$schedule_check = self::validate_schedule_rules( $tenant_data, $date_iso, $start_mins, $end_mins );
		if ( is_wp_error( $schedule_check ) ) {
			return $schedule_check;
		}

		$resources = self::get_tenant_resources( $tenant_data['id'] );

		$wpdb->query( 'START TRANSACTION' );
		$existing = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT id, resource_id, start_time, end_time FROM {$tbl_bookings} WHERE tenant_id = %s AND booking_date = %s AND id != %d AND status IN ('confirmed','pending') FOR UPDATE",
				$tenant_data['id'],
				$date_iso,
				$booking_row_id
			),
			ARRAY_A
		);

		$target_res   = '' !== $requested_res ? $requested_res : (string) ( $row['resource_id'] ?? '' );
		$selected_res = self::pick_available_resource( $resources, $existing, $target_res, $start_mins, $end_mins, $buffer );
		if ( is_wp_error( $selected_res ) ) {
			$wpdb->query( 'ROLLBACK' );
			return $selected_res;
		}

		$wpdb->update(
			$tbl_bookings,
			array(
				'booking_date'  => $date_iso,
				'start_time'    => $start_time,
				'end_time'      => $end_time,
				'resource_id'   => $selected_res['id'],
				'resource_name' => $selected_res['name'],
				'status'        => 'confirmed',
				'updated_at'    => current_time( 'mysql', true ),
			),
			array( 'id' => $booking_row_id ),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s' ),
			array( '%d' )
		);
		$wpdb->query( 'COMMIT' );

		if ( ! empty( $row['post_id'] ) && (int) $row['post_id'] > 0 ) {
			$pid = (int) $row['post_id'];
			update_post_meta( $pid, '_kk_date', $date_iso );
			update_post_meta( $pid, '_kk_start_time', $start_time );
			update_post_meta( $pid, '_kk_end_time', $end_time );
			update_post_meta( $pid, '_kk_resource_id', $selected_res['id'] );
			update_post_meta( $pid, '_kk_resource_name', $selected_res['name'] );
			update_post_meta( $pid, '_kk_status', 'confirmed' );
		}

		return array(
			'id'           => 'wp-appt-' . $booking_row_id,
			'date'         => $date_iso,
			'startTime'    => $start_time,
			'endTime'      => $end_time,
			'resourceId'   => $selected_res['id'],
			'resourceName' => $selected_res['name'],
		);
	}

	private static function pick_available_resource( array $resources, array $existing, string $requested_res, int $start_mins, int $end_mins, int $buffer ) {
		$candidates = $resources;
		if ( '' !== $requested_res ) {
			$candidates = array_values(
				array_filter(
					$resources,
					function ( $r ) use ( $requested_res ) {
						return $r['id'] === $requested_res;
					}
				)
			);
			if ( empty( $candidates ) ) {
				return new WP_Error( 'kk_resource_invalid', 'منبع یا متخصص انتخاب‌شده فعال نیست.', array( 'status' => 422 ) );
			}
		}

		foreach ( $candidates as $res ) {
			$overlaps = 0;
			foreach ( $existing as $ex ) {
				$ex_res = (string) ( $ex['resource_id'] ?? '' );
				if ( '' !== $ex_res && $ex_res !== $res['id'] ) {
					continue;
				}
				$ex_start = self::time_to_minutes( (string) $ex['start_time'] ) - $buffer;
				$ex_end   = self::time_to_minutes( (string) $ex['end_time'] ) + $buffer;
				if ( $start_mins < $ex_end && $end_mins > $ex_start ) {
					$overlaps++;
				}
			}
			if ( $overlaps < (int) $res['capacity'] ) {
				return $res;
			}
		}

		return new WP_Error( 'kk_slot_taken', 'ظرفیت این ساعت برای منبع انتخاب‌شده تکمیل است. لطفاً زمان دیگری انتخاب کنید.', array( 'status' => 409 ) );
	}

	public static function resolve_tenant_post_id( string $tenant_id ): int {
		if ( 0 === strpos( $tenant_id, 'wp-tenant-' ) ) {
			return absint( substr( $tenant_id, 10 ) );
		}
		if ( ctype_digit( $tenant_id ) ) {
			return absint( $tenant_id );
		}
		$found = get_posts(
			array(
				'post_type'      => 'kk_tenant',
				'post_status'    => 'publish',
				'posts_per_page' => 1,
				'meta_key'       => '_kk_slug',
				'meta_value'     => sanitize_title( $tenant_id ),
			)
		);
		return ! empty( $found ) ? $found[0]->ID : 0;
	}

	private static function resolve_monthly_booking_limit( array $tenant_data ): int {
		$limits = isset( $tenant_data['limitOverrides'] ) && is_array( $tenant_data['limitOverrides'] )
			? $tenant_data['limitOverrides']
			: array();
		if ( isset( $limits['maxMonthlyBookings'] ) ) {
			return (int) $limits['maxMonthlyBookings'];
		}

		$plans = KK_WP_Sync::get_json_option( KK_WP_Sync::OPT_PLANS, KK_WP_Sync::default_plans() );
		foreach ( $plans as $pl ) {
			if ( isset( $pl['id'] ) && $pl['id'] === ( $tenant_data['planId'] ?? 'free' ) ) {
				return (int) ( $pl['limits']['maxMonthlyBookings'] ?? 25 );
			}
		}
		return 25;
	}
}
