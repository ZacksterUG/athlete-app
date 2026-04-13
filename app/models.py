from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, date

db = SQLAlchemy()


class Athlete(db.Model):
    __tablename__ = 'athletes'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    fio = db.Column(db.String(255), nullable=False)
    birth_date = db.Column(db.Date, nullable=False)
    gender = db.Column(db.String(1))
    group_name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    test_sessions = db.relationship('TestSession', backref='athlete', cascade='all, delete-orphan')
    heart_rates = db.relationship('HeartRate', backref='athlete', cascade='all, delete-orphan')


class TestSession(db.Model):
    __tablename__ = 'test_sessions'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    athlete_id = db.Column(db.Integer, db.ForeignKey('athletes.id', ondelete='CASCADE'), nullable=False)
    test_date = db.Column(db.Date, nullable=False)
    comment = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    dynamometry = db.relationship('Dynamometry', backref='test_session', uselist=False, cascade='all, delete-orphan')
    differentiation = db.relationship('Differentiation', backref='test_session', uselist=False, cascade='all, delete-orphan')
    speed_strength = db.relationship('SpeedStrength', backref='test_session', uselist=False, cascade='all, delete-orphan')


class Dynamometry(db.Model):
    __tablename__ = 'dynamometry'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    test_session_id = db.Column(db.Integer, db.ForeignKey('test_sessions.id', ondelete='CASCADE'), nullable=False, unique=True)
    measurements = db.Column(db.JSON, nullable=False)
    max_value = db.Column(db.Float)
    avg_value = db.Column(db.Float)
    min_value = db.Column(db.Float)
    left_status = db.Column(db.String(20))
    right_status = db.Column(db.String(20))
    overall_status = db.Column(db.String(20))


class Differentiation(db.Model):
    __tablename__ = 'differentiation'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    test_session_id = db.Column(db.Integer, db.ForeignKey('test_sessions.id', ondelete='CASCADE'), nullable=False, unique=True)
    left_target_values = db.Column(db.JSON, nullable=False)
    left_actual_values = db.Column(db.JSON, nullable=False)
    left_error = db.Column(db.Float)
    right_target_values = db.Column(db.JSON, nullable=False)
    right_actual_values = db.Column(db.JSON, nullable=False)
    right_error = db.Column(db.Float)
    left_status = db.Column(db.String(20))
    right_status = db.Column(db.String(20))


class SpeedStrength(db.Model):
    __tablename__ = 'speed_strength'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    test_session_id = db.Column(db.Integer, db.ForeignKey('test_sessions.id', ondelete='CASCADE'), nullable=False, unique=True)
    jump_with_run = db.Column(db.JSON, nullable=False)
    jump_without_run = db.Column(db.JSON, nullable=False)
    jump_static = db.Column(db.JSON, nullable=False)
    diff_target_values = db.Column(db.JSON, nullable=False)
    diff_actual_values = db.Column(db.JSON, nullable=False)
    diff_error = db.Column(db.Float)
    run_status = db.Column(db.String(20))
    norun_status = db.Column(db.String(20))
    static_status = db.Column(db.String(20))
    diff_movement_status = db.Column(db.String(20))


class HeartRate(db.Model):
    __tablename__ = 'heart_rate'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    athlete_id = db.Column(db.Integer, db.ForeignKey('athletes.id', ondelete='CASCADE'), nullable=False)
    test_date = db.Column(db.Date, nullable=False)
    athlete_name = db.Column(db.String(255), nullable=False)
    pdf_file = db.Column(db.LargeBinary)
    pdf_filename = db.Column(db.String(255))
    measurements = db.Column(db.JSON, nullable=False)
    avg_hr = db.Column(db.Float)
    pano_threshold = db.Column(db.Float)
    anp_threshold = db.Column(db.Float)
