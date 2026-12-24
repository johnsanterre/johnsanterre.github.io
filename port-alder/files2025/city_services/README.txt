CITY SERVICES, DATA ROOM COPY

resident_reports/   Requests from residents. cityline_export_*.xml.gz is the old CityLine system, one file a month. portalder_connect_feed_*.jsonl.gz is the new Connect system, one request a line, in the order the server received them. A request can appear more than once in Connect if its record changed. zones.txt lists the Connect zones. phone_queue_acd.txt is the telephone switch report for the contact centre.
works_orders.db     SQLite copy of the yards' job system. Start with the tables called codes, areas and streets. Table wo_requests holds the request number a job came from.
power_company/      Texts sent by Alder Light & Power to customer groups, from the gateway log (date, time, MT sent or MO reply, group, part, text, delivery). Feeder lists come from the company.
inspections/        Street condition sheets by quarter (streets are drawn by lot, the same number in every district), housing visits, food hygiene records with their code list, and the public food register page.
interdepartment.mbox  Shared mailbox export, all departments. Opens in most mail programs.

Times are local clock times unless a file says otherwise. Names, spellings and codes are as staff typed them.
