# Create a storage bucket for static assets
resource "google_storage_bucket" "static_assets" {
  name          = "orbit-static-assets"
  location      = var.region
  storage_class = "STANDARD"

  uniform_bucket_level_access = true

  website {
    main_page_suffix = "index.html"
    not_found_page   = "404.html"
  }

  cors {
    origin          = ["https://orbit-app.com", "https://www.orbit-app.com"]
    method          = ["GET", "HEAD", "PUT", "POST", "DELETE"]
    response_header = ["*"]
    max_age_seconds = 3600
  }
}

# Create a CDN backend bucket
resource "google_compute_backend_bucket" "cdn_backend" {
  name        = "orbit-cdn-backend"
  description = "CDN backend for Orbit static assets"
  bucket_name = google_storage_bucket.static_assets.name
  enable_cdn  = true
}

# Create a URL map for the CDN
resource "google_compute_url_map" "cdn_url_map" {
  name            = "orbit-cdn-url-map"
  default_service = google_compute_backend_bucket.cdn_backend.self_link
}

# Create a global address for the CDN
resource "google_compute_global_address" "cdn_ip" {
  name = "orbit-cdn-ip"
}

# Create a global forwarding rule for the CDN
resource "google_compute_global_forwarding_rule" "cdn_forwarding_rule" {
  name       = "orbit-cdn-forwarding-rule"
  target     = google_compute_target_http_proxy.cdn_http_proxy.self_link
  port_range = "80"
  ip_address = google_compute_global_address.cdn_ip.address
}

resource "google_compute_target_http_proxy" "cdn_http_proxy" {
  name    = "orbit-cdn-http-proxy"
  url_map = google_compute_url_map.cdn_url_map.self_link
}