# Pub/Sub topic for notifications
resource "google_pubsub_topic" "notifications" {
  name = "orbit-notifications"
}

# Pub/Sub topic for analytics events
resource "google_pubsub_topic" "analytics" {
  name = "orbit-analytics"
}

# Pub/Sub subscription for notifications
resource "google_pubsub_subscription" "notifications_subscription" {
  name  = "orbit-notifications-subscription"
  topic = google_pubsub_topic.notifications.name

  ack_deadline_seconds = 20

  retry_policy {
    minimum_backoff = "10s"
    maximum_backoff = "600s"
  }

  expiration_policy {
    ttl = "" # Never expire
  }
}

# Pub/Sub subscription for analytics
resource "google_pubsub_subscription" "analytics_subscription" {
  name  = "orbit-analytics-subscription"
  topic = google_pubsub_topic.analytics.name

  ack_deadline_seconds = 30

  retry_policy {
    minimum_backoff = "10s"
    maximum_backoff = "600s"
  }

  expiration_policy {
    ttl = "2678400s" # 31 days
  }
}

# IAM binding for Pub/Sub
resource "google_pubsub_topic_iam_binding" "publisher" {
  topic = google_pubsub_topic.notifications.name
  role  = "roles/pubsub.publisher"
  members = [
    "serviceAccount:${google_service_account.gke_node.email}",
  ]
}

resource "google_pubsub_topic_iam_binding" "subscriber" {
  topic = google_pubsub_topic.notifications.name
  role  = "roles/pubsub.subscriber"
  members = [
    "serviceAccount:${google_service_account.gke_node.email}",
  ]
}