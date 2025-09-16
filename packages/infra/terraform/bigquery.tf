# BigQuery dataset for analytics
resource "google_bigquery_dataset" "analytics" {
  dataset_id                  = "orbit_analytics"
  friendly_name               = "Orbit Analytics"
  description                 = "Dataset for Orbit application analytics"
  location                    = var.region
  default_table_expiration_ms = 3600000 # 1 hour

  labels = {
    env = "production"
  }
}

# Table for user events
resource "google_bigquery_table" "user_events" {
  dataset_id = google_bigquery_dataset.analytics.dataset_id
  table_id   = "user_events"

  time_partitioning {
    type = "DAY"
  }

  schema = <<EOF
[
  {
    "name": "event_id",
    "type": "STRING",
    "mode": "REQUIRED"
  },
  {
    "name": "user_id",
    "type": "STRING",
    "mode": "REQUIRED"
  },
  {
    "name": "event_type",
    "type": "STRING",
    "mode": "REQUIRED"
  },
  {
    "name": "event_data",
    "type": "JSON",
    "mode": "NULLABLE"
  },
  {
    "name": "timestamp",
    "type": "TIMESTAMP",
    "mode": "REQUIRED"
  },
  {
    "name": "device_info",
    "type": "STRING",
    "mode": "NULLABLE"
  }
]
EOF

  labels = {
    env = "production"
  }
}

# Table for application metrics
resource "google_bigquery_table" "app_metrics" {
  dataset_id = google_bigquery_dataset.analytics.dataset_id
  table_id   = "app_metrics"

  time_partitioning {
    type = "DAY"
  }

  schema = <<EOF
[
  {
    "name": "metric_id",
    "type": "STRING",
    "mode": "REQUIRED"
  },
  {
    "name": "metric_name",
    "type": "STRING",
    "mode": "REQUIRED"
  },
  {
    "name": "metric_value",
    "type": "FLOAT",
    "mode": "REQUIRED"
  },
  {
    "name": "timestamp",
    "type": "TIMESTAMP",
    "mode": "REQUIRED"
  },
  {
    "name": "labels",
    "type": "JSON",
    "mode": "NULLABLE"
  }
]
EOF
}