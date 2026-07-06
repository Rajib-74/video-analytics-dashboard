from app import create_app

app = create_app()

if __name__ == '__main__':
    # Start the server on host 0.0.0.0 (all interfaces) and port 5000
    # Enable debug=True for hot reloading and descriptive console trace logs
    app.run(host='0.0.0.0', port=5000, debug=True)
