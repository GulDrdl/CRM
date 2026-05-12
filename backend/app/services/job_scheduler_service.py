from flask import current_app
import importlib

from app.services.customer_analytics_service import recompute_all_customer_metrics

_scheduler = None


def _run_daily_metrics_job(app):
    with app.app_context():
        result = recompute_all_customer_metrics()
        current_app.logger.info(
            'Daily metrics recompute finished: processed=%s failed=%s',
            result.get('processed', 0),
            result.get('failed', 0),
        )


def start_scheduler(app):
    global _scheduler

    if _scheduler is not None:
        return _scheduler

    try:
        scheduler_module = importlib.import_module('apscheduler.schedulers.background')
        BackgroundScheduler = getattr(scheduler_module, 'BackgroundScheduler')
    except Exception:
        app.logger.warning('APScheduler not installed. Daily metrics scheduler is disabled.')
        return None

    if not app.config.get('ENABLE_METRICS_SCHEDULER', True):
        app.logger.info('Daily metrics scheduler disabled by config.')
        return None

    hour_utc = int(app.config.get('METRICS_RECOMPUTE_HOUR_UTC', 2))

    scheduler = BackgroundScheduler(timezone='UTC')
    scheduler.add_job(
        func=lambda: _run_daily_metrics_job(app),
        trigger='cron',
        hour=hour_utc,
        minute=0,
        id='daily_customer_metrics_recompute',
        replace_existing=True,
        coalesce=True,
        max_instances=1,
    )
    scheduler.start()
    app.logger.info('Daily metrics scheduler started at %s:00 UTC.', hour_utc)

    _scheduler = scheduler
    return scheduler
