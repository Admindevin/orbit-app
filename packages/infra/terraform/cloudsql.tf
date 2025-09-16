resource "google_sql_database_instance" "main" {
  name             = "orbit-db-instance"
  database_version = "POSTGRES_15"
  region           = var.region

  settings {
    tier = "db-custom-4-15360"
    disk_size = 100
    disk_type = "PD_SSD"
    disk_autoresize = true

    ip_configuration {
      ipv4_enabled    = false
      private_network = google_compute_network.vpc.id
    }

    backup_configuration {
      enabled = true
      start_time = "02:00"
    }

    maintenance_window {
      day  = 7
      hour = 3
      update_track = "stable"
    }
  }

  deletion_protection = false
}

resource "google_sql_database" "database" {
  name     = "orbit"
  instance = google_sql_database_instance.main.name
}

resource "google_sql_user" "users" {
  name     = "orbit-user"
  instance = google_sql_database_instance.main.name
  password = var.db_password
}

# Create a secret for the database connection string
resource "google_secret_manager_secret" "db_connection" {
  secret_id = "db-connection-string"

  replication {
    automatic = true
  }
}

resource "google_secret_manager_secret_version" "db_connection_version" {
  secret = google_secret_manager_secret.db_connection.id
  secret_data = "postgresql://${google_sql_user.users.name}:${var.db_password}@/${google_sql_database.database.name}?host=/cloudsql/${google_sql_database_instance.main.connection_name}"
}