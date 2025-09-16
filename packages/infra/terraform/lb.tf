# Reserve a static IP address
resource "google_compute_global_address" "lb_ip" {
  name = "orbit-lb-ip"
}

# Create a health check
resource "google_compute_health_check" "backend_health_check" {
  name = "orbit-backend-health-check"

  timeout_sec        = 5
  check_interval_sec = 15
  healthy_threshold  = 2

  http_health_check {
    port         = 3000
    request_path = "/health"
  }
}

# Create backend service
resource "google_compute_backend_service" "backend_service" {
  name                  = "orbit-backend-service"
  protocol              = "HTTP"
  port_name             = "http"
  load_balancing_scheme = "EXTERNAL"
  timeout_sec           = 30

  backend {
    group = google_compute_region_network_endpoint_group.backend_neg.id
  }

  health_checks = [google_compute_health_check.backend_health_check.id]
}

# Create a URL map
resource "google_compute_url_map" "lb_url_map" {
  name            = "orbit-lb-url-map"

  default_service = google_compute_backend_service.backend_service.id

  host_rule {
    hosts        = ["api.orbit-app.com"]
    path_matcher = "api"
  }

  path_matcher {
    name            = "api"
    default_service = google_compute_backend_service.backend_service.id

    path_rule {
      paths   = ["/*"]
      service = google_compute_backend_service.backend_service.id
    }
  }
}

# Create target HTTP proxy
resource "google_compute_target_http_proxy" "http_proxy" {
  name    = "orbit-http-proxy"
  url_map = google_compute_url_map.lb_url_map.self_link
}

# Create forwarding rule
resource "google_compute_global_forwarding_rule" "http_forwarding_rule" {
  name       = "orbit-http-forwarding-rule"
  target     = google_compute_target_http_proxy.http_proxy.self_link
  port_range = "80"
  ip_address = google_compute_global_address.lb_ip.address
}

# Create SSL certificate
resource "google_compute_managed_ssl_certificate" "ssl_cert" {
  name = "orbit-ssl-cert"

  managed {
    domains = ["orbit-app.com", "www.orbit-app.com", "api.orbit-app.com"]
  }
}

# Create target HTTPS proxy
resource "google_compute_target_https_proxy" "https_proxy" {
  name             = "orbit-https-proxy"
  url_map          = google_compute_url_map.lb_url_map.self_link
  ssl_certificates = [google_compute_managed_ssl_certificate.ssl_cert.self_link]
}

# Create HTTPS forwarding rule
resource "google_compute_global_forwarding_rule" "https_forwarding_rule" {
  name       = "orbit-https-forwarding-rule"
  target     = google_compute_target_https_proxy.https_proxy.self_link
  port_range = "443"
  ip_address = google_compute_global_address.lb_ip.address
}