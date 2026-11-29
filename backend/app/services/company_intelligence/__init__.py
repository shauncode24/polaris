# app.services.company_intelligence
#
# Deliberately thin: rows are written by job_intelligence/builder.py's single
# extraction call, and this package only reads them, so another source of
# company information can add its own writes here without touching Job
# Intelligence.