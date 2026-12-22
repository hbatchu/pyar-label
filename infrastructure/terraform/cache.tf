# ElastiCache Serverless Redis — pay only for storage + ECPUs you use.
# Used for cart sessions, OTP store, rate limiting, ShipRocket token cache.

resource "aws_elasticache_subnet_group" "redis" {
  name       = "${local.name}-redis-subnet"
  subnet_ids = [for s in aws_subnet.private : s.id]
}

resource "aws_elasticache_serverless_cache" "redis" {
  engine               = "redis"
  name                 = "${local.name}-redis"
  description          = "Pyar session + rate-limit cache"
  major_engine_version = "7"

  cache_usage_limits {
    data_storage {
      maximum = 1   # GB
      unit    = "GB"
    }
    ecpu_per_second {
      maximum = 1000
    }
  }

  subnet_ids         = [for s in aws_subnet.private : s.id]
  security_group_ids = [aws_security_group.cache.id]
}

output "redis_endpoint" {
  value = aws_elasticache_serverless_cache.redis.endpoint[0].address
}
