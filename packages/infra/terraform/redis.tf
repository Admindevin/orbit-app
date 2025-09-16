resource "google_redis_instance" "cache" {
  name           = "orbit-redis-cache"
  tier           = "STANDARD_HA"
  memory_size_gb = 5

  region                  = var.region
  location_id             = "${var.region}-a"
  alternative_location_id = "${var.region}-b"

  redis_version     = "REDIS_6_X"
  display_name      = "Orbit Redis Cache"
  reserved_ip_range = "10.10.1.0/29"

  connect_mode = "PRIVATE_SERVICE_ACCESS"

  maintenance_policy {
    weekly_maintenance_window {
      day = "SUNDAY"
      start_time {
        hours   = 2
        minutes = 0
        seconds = 0
        nanos   = 0
      }
    }
  }
}

# Create a secret for Redis connection
resource "google_secret_manager_secret" "redis_connection" {
  secret_id = "redis-connection-string"

  replication {
    automatic = true
  }
}

resource "google_secret_manager_secret_version" "redis_connection_version" {
  secret = google_secret_manager_secret.redis_connection.id
  secret_data = "redis://${google_redis_instance.cache.host}:${google_redis_instance.cache.port}"
}