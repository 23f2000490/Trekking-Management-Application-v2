from flask import Flask
from flask_security import Security, SQLAlchemyUserDatastore
from config import Config
from extensions import db
from models import User, Role

user_datastore = SQLAlchemyUserDatastore(db, User, Role)


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    Security(app, user_datastore)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)