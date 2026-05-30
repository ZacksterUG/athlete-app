import os, statistics
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from models import db, Athlete, TestSession, Dynamometry, Differentiation, SpeedStrength, HeartRate
from datetime import datetime, date
from report_generator import generate_report

app = Flask(__name__)
CORS(app)  # Для разработки; в проде nginx проксирует без CORS
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get(
    'DATABASE_URL', 'postgresql://postgres:postgres@postgres:5432/athletes_db'
)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)


# ---- Athletes API ----

@app.route('/api/athletes', methods=['GET'])
def get_athletes():
    search = request.args.get('search', '')
    query = Athlete.query
    if search:
        query = query.filter(Athlete.fio.ilike(f'%{search}%'))
    athletes = query.order_by(Athlete.fio).all()
    return jsonify([{
        'id': a.id,
        'fio': a.fio,
        'birth_date': a.birth_date.isoformat(),
        'gender': a.gender,
        'group_name': a.group_name,
    } for a in athletes])


@app.route('/api/athletes', methods=['POST'])
def create_athlete():
    data = request.json
    athlete = Athlete(
        fio=data['fio'],
        birth_date=datetime.fromisoformat(data['birth_date']).date(),
        gender=data.get('gender'),
        group_name=data['group_name'],
    )
    db.session.add(athlete)
    db.session.commit()
    return jsonify({'id': athlete.id}), 201


@app.route('/api/athletes/<int:athlete_id>', methods=['GET'])
def get_athlete(athlete_id):
    athlete = Athlete.query.get_or_404(athlete_id)
    return jsonify({
        'id': athlete.id,
        'fio': athlete.fio,
        'birth_date': athlete.birth_date.isoformat(),
        'gender': athlete.gender,
        'group_name': athlete.group_name,
    })


@app.route('/api/athletes/<int:athlete_id>/sessions', methods=['GET'])
def get_sessions(athlete_id):
    sessions = TestSession.query.filter_by(athlete_id=athlete_id).order_by(TestSession.test_date.desc()).all()
    result = []
    for s in sessions:
        item = {
            'id': s.id,
            'test_date': s.test_date.isoformat(),
            'comment': s.comment,
        }
        if s.dynamometry:
            item['dynamometry'] = {
                'measurements': s.dynamometry.measurements,
                'max_value': s.dynamometry.max_value,
                'avg_value': s.dynamometry.avg_value,
                'min_value': s.dynamometry.min_value,
                'left_status': s.dynamometry.left_status,
                'right_status': s.dynamometry.right_status,
                'overall_status': s.dynamometry.overall_status,
            }
        if s.differentiation:
            item['differentiation'] = {
                'left_target_values': s.differentiation.left_target_values,
                'left_actual_values': s.differentiation.left_actual_values,
                'left_error': s.differentiation.left_error,
                'right_target_values': s.differentiation.right_target_values,
                'right_actual_values': s.differentiation.right_actual_values,
                'right_error': s.differentiation.right_error,
                'left_status': s.differentiation.left_status,
                'right_status': s.differentiation.right_status,
            }
        if s.speed_strength:
            item['speed_strength'] = {
                'jump_with_run': s.speed_strength.jump_with_run,
                'jump_without_run': s.speed_strength.jump_without_run,
                'jump_static': s.speed_strength.jump_static,
                'diff_target_values': s.speed_strength.diff_target_values,
                'diff_actual_values': s.speed_strength.diff_actual_values,
                'diff_error': s.speed_strength.diff_error,
                'run_status': s.speed_strength.run_status,
                'norun_status': s.speed_strength.norun_status,
                'static_status': s.speed_strength.static_status,
                'diff_movement_status': s.speed_strength.diff_movement_status,
            }
        result.append(item)
    return jsonify(result)


@app.route('/api/test-sessions', methods=['POST'])
def create_test_session():
    data = request.json
    session = TestSession(
        athlete_id=data['athlete_id'],
        test_date=datetime.fromisoformat(data['test_date']).date(),
        comment=data.get('comment'),
    )
    db.session.add(session)
    db.session.flush()

    # Dynamometry
    if 'dynamometry' in data:
        d = data['dynamometry']
        measurements = d['measurements']
        all_values = measurements.get('left', []) + measurements.get('right', [])
        dyn = Dynamometry(
            test_session_id=session.id,
            measurements=measurements,
            max_value=max(all_values) if all_values else None,
            avg_value=sum(all_values) / len(all_values) if all_values else None,
            min_value=min(all_values) if all_values else None,
            left_status=d.get('left_status'),
            right_status=d.get('right_status'),
            overall_status=d.get('overall_status'),
        )
        db.session.add(dyn)

    # Differentiation
    if 'differentiation' in data:
        diff = data['differentiation']
        left_target = diff.get('left_target_values', [])
        left_actual = diff.get('left_actual_values', [])
        right_target = diff.get('right_target_values', [])
        right_actual = diff.get('right_actual_values', [])

        left_error = calc_error(left_actual, left_target)
        right_error = calc_error(right_actual, right_target)

        dif = Differentiation(
            test_session_id=session.id,
            left_target_values=left_target,
            left_actual_values=left_actual,
            left_error=left_error,
            right_target_values=right_target,
            right_actual_values=right_actual,
            right_error=right_error,
            left_status=diff.get('left_status'),
            right_status=diff.get('right_status'),
        )
        db.session.add(dif)

    # Speed Strength
    if 'speed_strength' in data:
        ss = data['speed_strength']
        speed = SpeedStrength(
            test_session_id=session.id,
            jump_with_run=ss.get('jump_with_run', []),
            jump_without_run=ss.get('jump_without_run', []),
            jump_static=ss.get('jump_static', []),
            diff_target_values=ss.get('diff_target_values', []),
            diff_actual_values=ss.get('diff_actual_values', []),
            diff_error=ss.get('diff_error'),
            run_status=ss.get('run_status'),
            norun_status=ss.get('norun_status'),
            static_status=ss.get('static_status'),
            diff_movement_status=ss.get('diff_movement_status'),
        )
        db.session.add(speed)

    db.session.commit()
    return jsonify({'id': session.id}), 201


@app.route('/api/test-sessions/<int:session_id>', methods=['GET'])
def get_test_session(session_id):
    session = TestSession.query.get_or_404(session_id)
    result = {
        'id': session.id,
        'athlete_id': session.athlete_id,
        'test_date': session.test_date.isoformat(),
        'comment': session.comment,
    }
    if session.dynamometry:
        result['dynamometry'] = {
            'measurements': session.dynamometry.measurements,
            'max_value': session.dynamometry.max_value,
            'avg_value': session.dynamometry.avg_value,
            'min_value': session.dynamometry.min_value,
            'left_status': session.dynamometry.left_status,
            'right_status': session.dynamometry.right_status,
            'overall_status': session.dynamometry.overall_status,
        }
    if session.differentiation:
        result['differentiation'] = {
            'left_target_values': session.differentiation.left_target_values,
            'left_actual_values': session.differentiation.left_actual_values,
            'left_error': session.differentiation.left_error,
            'right_target_values': session.differentiation.right_target_values,
            'right_actual_values': session.differentiation.right_actual_values,
            'right_error': session.differentiation.right_error,
            'left_status': session.differentiation.left_status,
            'right_status': session.differentiation.right_status,
        }
    if session.speed_strength:
        result['speed_strength'] = {
            'jump_with_run': session.speed_strength.jump_with_run,
            'jump_without_run': session.speed_strength.jump_without_run,
            'jump_static': session.speed_strength.jump_static,
            'diff_target_values': session.speed_strength.diff_target_values,
            'diff_actual_values': session.speed_strength.diff_actual_values,
            'diff_error': session.speed_strength.diff_error,
            'run_status': session.speed_strength.run_status,
            'norun_status': session.speed_strength.norun_status,
            'static_status': session.speed_strength.static_status,
            'diff_movement_status': session.speed_strength.diff_movement_status,
        }
    return jsonify(result)


@app.route('/api/test-sessions/<int:session_id>', methods=['PUT'])
def update_test_session(session_id):
    session = TestSession.query.get_or_404(session_id)
    data = request.json

    session.test_date = datetime.fromisoformat(data.get('test_date', session.test_date.isoformat())).date()
    session.comment = data.get('comment', session.comment)

    # Dynamometry
    if 'dynamometry' in data:
        d = data['dynamometry']
        if session.dynamometry:
            dyn = session.dynamometry
            dyn.measurements = d['measurements']
            all_values = d['measurements'].get('left', []) + d['measurements'].get('right', [])
            dyn.max_value = max(all_values) if all_values else None
            dyn.avg_value = sum(all_values) / len(all_values) if all_values else None
            dyn.min_value = min(all_values) if all_values else None
            dyn.left_status = d.get('left_status')
            dyn.right_status = d.get('right_status')
            dyn.overall_status = d.get('overall_status')
        else:
            measurements = d['measurements']
            all_values = measurements.get('left', []) + measurements.get('right', [])
            dyn = Dynamometry(
                test_session_id=session.id,
                measurements=measurements,
                max_value=max(all_values) if all_values else None,
                avg_value=sum(all_values) / len(all_values) if all_values else None,
                min_value=min(all_values) if all_values else None,
                left_status=d.get('left_status'),
                right_status=d.get('right_status'),
                overall_status=d.get('overall_status'),
            )
            db.session.add(dyn)

    # Differentiation
    if 'differentiation' in data:
        diff = data['differentiation']
        left_target = diff.get('left_target_values', [])
        left_actual = diff.get('left_actual_values', [])
        right_target = diff.get('right_target_values', [])
        right_actual = diff.get('right_actual_values', [])
        left_error = calc_error(left_actual, left_target)
        right_error = calc_error(right_actual, right_target)

        if session.differentiation:
            dif = session.differentiation
            dif.left_target_values = left_target
            dif.left_actual_values = left_actual
            dif.left_error = left_error
            dif.right_target_values = right_target
            dif.right_actual_values = right_actual
            dif.right_error = right_error
            dif.left_status = diff.get('left_status')
            dif.right_status = diff.get('right_status')
        else:
            dif = Differentiation(
                test_session_id=session.id,
                left_target_values=left_target,
                left_actual_values=left_actual,
                left_error=left_error,
                right_target_values=right_target,
                right_actual_values=right_actual,
                right_error=right_error,
                left_status=diff.get('left_status'),
                right_status=diff.get('right_status'),
            )
            db.session.add(dif)

    # Speed Strength
    if 'speed_strength' in data:
        ss = data['speed_strength']
        if session.speed_strength:
            speed = session.speed_strength
            speed.jump_with_run = ss.get('jump_with_run', [])
            speed.jump_without_run = ss.get('jump_without_run', [])
            speed.jump_static = ss.get('jump_static', [])
            speed.diff_target_values = ss.get('diff_target_values', [])
            speed.diff_actual_values = ss.get('diff_actual_values', [])
            speed.diff_error = ss.get('diff_error')
            speed.run_status = ss.get('run_status')
            speed.norun_status = ss.get('norun_status')
            speed.static_status = ss.get('static_status')
            speed.diff_movement_status = ss.get('diff_movement_status')
        else:
            speed = SpeedStrength(
                test_session_id=session.id,
                jump_with_run=ss.get('jump_with_run', []),
                jump_without_run=ss.get('jump_without_run', []),
                jump_static=ss.get('jump_static', []),
                diff_target_values=ss.get('diff_target_values', []),
                diff_actual_values=ss.get('diff_actual_values', []),
                diff_error=ss.get('diff_error'),
                run_status=ss.get('run_status'),
                norun_status=ss.get('norun_status'),
                static_status=ss.get('static_status'),
                diff_movement_status=ss.get('diff_movement_status'),
            )
            db.session.add(speed)

    db.session.commit()
    return jsonify({'id': session.id})


@app.route('/api/test-sessions/<int:session_id>', methods=['DELETE'])
def delete_test_session(session_id):
    session = TestSession.query.get_or_404(session_id)
    db.session.delete(session)
    db.session.commit()
    return jsonify({'message': 'Session deleted'}), 200


@app.route('/api/heart-rate', methods=['GET'])
def get_heart_rates():
    athlete_id = request.args.get('athlete_id', type=int)
    query = HeartRate.query
    if athlete_id:
        query = query.filter_by(athlete_id=athlete_id)
    records = query.order_by(HeartRate.test_date.desc()).all()
    return jsonify([{
        'id': r.id,
        'athlete_id': r.athlete_id,
        'test_date': r.test_date.isoformat(),
        'athlete_name': r.athlete_name,
        'avg_hr': r.avg_hr,
        'pano_threshold': r.pano_threshold,
        'anp_threshold': r.anp_threshold,
        'measurement_count': len(r.measurements) if isinstance(r.measurements, list) else 0,
    } for r in records])


@app.route('/api/heart-rate/<int:hr_id>', methods=['GET'])
def get_heart_rate(hr_id):
    hr = HeartRate.query.get_or_404(hr_id)
    return jsonify({
        'id': hr.id,
        'athlete_id': hr.athlete_id,
        'test_date': hr.test_date.isoformat(),
        'athlete_name': hr.athlete_name,
        'measurements': hr.measurements,
        'avg_hr': hr.avg_hr,
        'pano_threshold': hr.pano_threshold,
        'anp_threshold': hr.anp_threshold,
    })


@app.route('/api/heart-rate', methods=['POST'])
def create_heart_rate():
    data = request.json
    hr = HeartRate(
        athlete_id=data['athlete_id'],
        test_date=datetime.fromisoformat(data['test_date']).date(),
        athlete_name=data['athlete_name'],
        measurements=data['measurements'],
        avg_hr=data.get('avg_hr'),
        pano_threshold=data.get('pano_threshold'),
        anp_threshold=data.get('anp_threshold'),
    )
    db.session.add(hr)
    db.session.commit()
    return jsonify({'id': hr.id}), 201


def calc_error(actual, target):
    if not actual or not target:
        return None
    n = min(len(actual), len(target))
    if n == 0:
        return None
    total = 0
    for i in range(n):
        if target[i] != 0:
            total += abs(actual[i] - target[i]) / target[i] * 100
    return total / n


@app.route('/api/report/generate', methods=['POST'])
def generate_report_endpoint():
    data = request.json
    users = data.get("users", [])
    if not users:
        return jsonify({"error": "users array is required"}), 400

    athletes_data = []
    for u in users:
        athlete = Athlete.query.get(u["id"])
        session = TestSession.query.get(u["test_id"])
        if not athlete or not session:
            continue

        row = {"fio": athlete.fio}
        today = date.today()
        row["age"] = today.year - athlete.birth_date.year - (
            (today.month, today.day) < (athlete.birth_date.month, athlete.birth_date.day)
        )

        hr_id = u.get("heart_rate_test_id")
        if hr_id:
            hr = HeartRate.query.get(hr_id)
            if hr and hr.pano_threshold is not None:
                row["pano"] = hr.pano_threshold

        if session.speed_strength:
            ss = session.speed_strength

            if ss.jump_static:
                row["leg_strength"] = round(sum(ss.jump_static) / len(ss.jump_static), 1)

            all_jumps = (ss.jump_with_run or []) + (ss.jump_without_run or [])
            if all_jumps:
                row["coord_legs"] = round(sum(all_jumps) / len(all_jumps), 1)

            jwr = max(ss.jump_with_run) if ss.jump_with_run else None
            jwor = max(ss.jump_without_run) if ss.jump_without_run else None
            jst = max(ss.jump_static) if ss.jump_static else None
            if jwr is not None and jwor is not None and jwor != 0:
                row["coord_index"] = round((jwr - jwor) / jwor * 100, 1)
            if jwor is not None and jst is not None and jst != 0:
                row["elasticity"] = round((jwor - jst) / jst * 100, 1)

        if session.differentiation:
            d = session.differentiation
            if d.left_error is not None:
                row["diff_left"] = round(d.left_error, 1)
            if d.right_error is not None:
                row["diff_right"] = round(d.right_error, 1)
        if session.speed_strength:
            ss = session.speed_strength
            if ss.diff_error is not None:
                row["diff_legs"] = round(ss.diff_error, 1)
            elif ss.diff_target_values and ss.diff_actual_values:
                err = calc_error(ss.diff_actual_values, ss.diff_target_values)
                if err is not None:
                    row["diff_legs"] = round(err, 1)

        STATUS_MAP = {"good": 2, "warning": 1, "danger": 0}
        STATUS_LABELS = {2: "Высокий", 1: "Средний", 0: "Низкий"}
        scores = []
        if session.dynamometry:
            for s in (session.dynamometry.left_status, session.dynamometry.right_status, session.dynamometry.overall_status):
                if s in STATUS_MAP:
                    scores.append(STATUS_MAP[s])
        if session.differentiation:
            for s in (session.differentiation.left_status, session.differentiation.right_status):
                if s in STATUS_MAP:
                    scores.append(STATUS_MAP[s])
        if session.speed_strength:
            ss = session.speed_strength
            for s in (ss.run_status, ss.norun_status, ss.static_status, ss.diff_movement_status):
                if s in STATUS_MAP:
                    scores.append(STATUS_MAP[s])
        if scores:
            avg = round(sum(scores) / len(scores))
            row["conclusion"] = STATUS_LABELS.get(avg, str(avg))

        athletes_data.append(row)

    if not athletes_data:
        return jsonify({"error": "Could not build any athlete records"}), 400

    stats_values = {}
    for field in ("diff_left", "diff_right", "diff_legs"):
        vals = [r[field] for r in athletes_data if field in r and r[field] is not None]
        if len(vals) >= 2:
            mean = statistics.mean(vals)
            stdev = statistics.stdev(vals)
            stats_values[f"{field}_mean"] = round(mean, 1)
            stats_values[f"{field}_std_err"] = round(stdev / (len(vals) ** 0.5), 1)
            stats_values[f"{field}_sigma"] = round(stdev, 1)

    template = os.path.join(os.path.dirname(__file__), "report_template_v2.xlsx")
    buf = generate_report(athletes_data, stats_values, template)

    return send_file(
        buf,
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        as_attachment=True,
        download_name=f'report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx',
    )


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
