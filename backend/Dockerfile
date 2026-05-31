FROM php:8.2-cli-alpine

# Install system dependencies and PHP extensions
RUN apk add --no-cache \
    git \
    unzip \
    libzip-dev \
    linux-headers \
    bash \
    && docker-php-ext-install zip sockets

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer


# Set up workspace
WORKDIR /var/www/html

# Expose the PHP development server port
EXPOSE 8000

# Start PHP built-in webserver by default
CMD ["sh", "-c", "composer install --no-interaction && php -S 0.0.0.0:8000 -t public"]

