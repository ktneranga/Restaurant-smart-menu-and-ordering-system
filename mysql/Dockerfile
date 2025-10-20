FROM mysql:8.0

# Set environment variables
ENV MYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD:-password}
ENV MYSQL_DATABASE=${MYSQL_DATABASE:-restaurant_qr}
ENV MYSQL_USER=${MYSQL_USER:-restaurant}
ENV MYSQL_PASSWORD=${MYSQL_PASSWORD:-password}

# Expose port
EXPOSE 3306

# Use the default entrypoint and command
