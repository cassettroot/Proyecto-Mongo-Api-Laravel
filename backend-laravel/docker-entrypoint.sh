#!/bin/sh
set -e

if [ ! -f /var/www/.env ] && [ -f /var/www/.env.example ]; then
    cp /var/www/.env.example /var/www/.env
fi

if [ ! -f /var/www/vendor/autoload.php ]; then
    echo "Instalando dependencias de Composer..."
    composer install --no-interaction --prefer-dist
fi

if grep -q '^APP_KEY=$' /var/www/.env 2>/dev/null; then
    php artisan key:generate --force
fi

exec php artisan serve --host=0.0.0.0 --port=8000
