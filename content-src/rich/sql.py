#!/usr/bin/env python3
"""Rich SQL lessons for the "7 lists" page. Every result table shown on the site comes from really
running the query here (SQLite), so an example can't show wrong output. Run: python3 content-src/rich/sql.py"""
import json, sqlite3, pathlib

SETUP = """
CREATE TABLE employees(id INTEGER PRIMARY KEY, name TEXT, dept TEXT, salary INTEGER, manager_id INTEGER);
INSERT INTO employees VALUES (1,'Asha','Eng',180,NULL),(2,'Ravi','Eng',150,1),(3,'Meena','Eng',150,1),
 (4,'John','Sales',90,1),(5,'Fatima','Sales',120,4),(6,'Kiran','Sales',70,4);
CREATE TABLE customers(id INTEGER PRIMARY KEY, name TEXT, city TEXT);
INSERT INTO customers VALUES (1,'Neha','Bengaluru'),(2,'Arjun','Pune'),(3,'Sara','Bengaluru');
CREATE TABLE orders(id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, coupon TEXT);
INSERT INTO orders VALUES (101,1,250,'WELCOME'),(102,1,400,NULL),(103,2,150,NULL),(104,1,100,'FEST');
"""
def db():
    c = sqlite3.connect(':memory:'); c.executescript(SETUP); return c

def table(c, sql, title):
    cur = c.execute(sql)
    return {'title': title, 'cols': [d[0] for d in cur.description], 'rows': [['NULL' if v is None else v for v in r] for r in cur.fetchall()]}

L = []
def lesson(i, story, data, code, why, mistake, q, a, quiz, options, answer, explain, run=None, result='Result'):
    c = db()
    d = {'story': story, 'code': code, 'why': why, 'mistake': mistake, 'ask': [q, a],
         'quiz': {'q': quiz, 'options': options, 'answer': answer, 'why': explain},
         'data': [table(c, f'SELECT * FROM {t}', t) for t in data]}
    out = run if run is not None else code
    if out: d['result'] = table(c, out, result)
    assert 0 <= answer < len(options)
    assert len(L) == i
    L.append(d)

lesson(0, 'Your manager pings you: “Who are the two best paid people in Engineering?” You don’t scroll through the whole sheet. You tell the database which columns, which rows, what order and how many.',
 ['employees'], "SELECT name, salary\nFROM employees\nWHERE dept = 'Eng'\nORDER BY salary DESC\nLIMIT 2;",
 ['FROM picks the table.', 'WHERE throws away everyone outside Engineering.', 'ORDER BY puts the highest salary first.', 'LIMIT 2 keeps only the top two rows.'],
 'Using LIMIT without ORDER BY. The database may then return any two rows, and it can change tomorrow.',
 'Ravi and Meena both earn 150. Which one is second?', 'It’s not guaranteed. Add a tie-breaker, such as ORDER BY salary DESC, id, so the answer is always the same.',
 'Which part runs first?', ['SELECT', 'FROM', 'ORDER BY'], 1, 'The database reads FROM first, then filters, then picks columns, then sorts.')

lesson(1, 'A food app keeps customers in one table and orders in another. To print “who ordered what”, you have to stitch them together. A LEFT JOIN also keeps Sara, who never ordered, so you can send her a coupon.',
 ['customers', 'orders'], "SELECT c.name, o.id AS order_id, o.amount\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nORDER BY c.id, o.id;",
 ['Every customer row looks for orders with the same customer_id.', 'Neha matches three orders, so she appears three times.', 'Sara matches none. LEFT JOIN keeps her and fills the order columns with NULL.', 'An INNER JOIN would drop Sara completely.', 'RIGHT JOIN keeps every right-table row instead, FULL keeps both sides, and a self join joins a table to itself (employee to manager).'],
 'Putting a filter on the right table in WHERE (WHERE o.amount > 200). It removes the NULL rows and quietly turns your LEFT JOIN into an INNER JOIN. Put that condition in ON.',
 'How do you find customers who never ordered?', 'LEFT JOIN orders, then WHERE o.id IS NULL. NOT EXISTS also works and reads well.',
 'With INNER JOIN, how many rows would this return?', ['3', '4', '5'], 1, 'There are four orders and each has a matching customer. Sara has no order, so she is gone.')

lesson(2, 'Finance asks: “Which teams cost more than ₹300k, and how many people are in them?” Now you don’t care about single people. You want one row per team.',
 ['employees'], "SELECT dept, COUNT(*) AS people, SUM(salary) AS total\nFROM employees\nWHERE salary > 80\nGROUP BY dept\nHAVING SUM(salary) > 300;",
 ['WHERE runs first and drops Kiran (70).', 'GROUP BY folds the remaining rows into one per department.', 'COUNT and SUM work inside each group.', 'HAVING then drops groups: Sales totals 210, so only Eng is left.'],
 'Writing WHERE SUM(salary) > 300. The sum doesn’t exist yet when WHERE runs.',
 'WHERE vs HAVING in one line?', 'WHERE filters rows before grouping. HAVING filters groups after grouping.',
 'Remove the WHERE line. What is the Sales total?', ['210', '280', '300'], 1, '90 + 120 + 70 = 280, still below 300.')

lesson(3, '“Show customers who have ordered at least once.” You only need names from customers. You just need to know whether an order exists.',
 ['customers', 'orders'], "SELECT name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o\n  WHERE o.customer_id = c.id);",
 ['For each customer, the inner query looks for one matching order.', 'EXISTS stops at the first match.', 'Neha is listed once, even with three orders.', 'A plain JOIN would repeat her three times and need DISTINCT.'],
 'Using a JOIN, getting duplicate names, then hiding the problem with DISTINCT.',
 'When do you choose a join over a subquery?', 'When the output needs columns from both tables. For a yes/no check, use EXISTS.',
 'Change EXISTS to NOT EXISTS. Who comes out?', ['Neha', 'Arjun', 'Sara'], 2, 'Sara is the only customer without an order.')

lesson(4, 'HR wants the salary ranking inside each team, but still wants to see every person. GROUP BY would squash people together. A window function ranks them and keeps every row.',
 ['employees'], "SELECT name, dept, salary,\n  DENSE_RANK() OVER (\n    PARTITION BY dept\n    ORDER BY salary DESC) AS rnk\nFROM employees\nORDER BY dept, rnk;",
 ['PARTITION BY dept restarts the ranking for each team.', 'ORDER BY inside OVER decides who is number 1.', 'Ravi and Meena tie, so both get rank 2.', 'DENSE_RANK doesn’t skip numbers after a tie. RANK would.'],
 'Trying WHERE rnk = 1 in the same query. Window functions run after WHERE, so wrap it in a subquery or CTE first.',
 'ROW_NUMBER, RANK, DENSE_RANK: what differs?', 'On ties: ROW_NUMBER gives 1,2,3. RANK gives 1,2,2,4. DENSE_RANK gives 1,2,2,3.',
 'With RANK and a fourth Eng person earning 100, what rank would they get?', ['3', '4', '2'], 1, 'RANK counts the tied pair as two places: 1, 2, 2, then 4.')

lesson(5, 'Who reports to Asha, directly or through someone else? You don’t know how deep the org chart goes, so the query has to walk down it level by level.',
 ['employees'], "WITH RECURSIVE team AS (\n  SELECT id, name, 0 AS level\n  FROM employees WHERE id = 1\n  UNION ALL\n  SELECT e.id, e.name, t.level + 1\n  FROM employees e\n  JOIN team t ON e.manager_id = t.id)\nSELECT name, level FROM team\nORDER BY level, id;",
 ['The first SELECT is the starting point: Asha, level 0.', 'The second SELECT finds people whose manager is already in the list.', 'It repeats until no new person is found.', 'Fatima and Kiran appear at level 2, under John.'],
 'Forgetting that bad data can loop (A manages B, B manages A). Add a depth limit.',
 'Why use a CTE at all?', 'It gives a step a name, so a long query reads top to bottom. Recursion is the thing only a CTE can do.',
 'What level is John?', ['0', '1', '2'], 1, 'John reports straight to Asha.')

lesson(6, 'Your report says only one order didn’t use the WELCOME coupon. There are really three. NULL means “unknown”, and SQL won’t guess.',
 ['orders'], "SELECT COUNT(*) AS all_orders,\n  COUNT(coupon) AS with_coupon,\n  SUM(coupon <> 'WELCOME') AS not_welcome,\n  SUM(COALESCE(coupon,'') <> 'WELCOME') AS correct\nFROM orders;",
 ['COUNT(*) counts rows.', 'COUNT(coupon) skips the NULLs.', "NULL <> 'WELCOME' is neither true nor false, so those rows aren’t counted.", 'COALESCE swaps NULL for an empty string, which can be compared.'],
 'Writing coupon = NULL. It never matches. Use IS NULL.',
 'Why can NOT IN return nothing?', 'If the list contains a NULL, every comparison becomes unknown. Use NOT EXISTS.',
 'What does NULL = NULL give?', ['True', 'False', 'Unknown'], 2, 'Two unknown values can’t be said to be equal.')

lesson(7, 'The most asked SQL question in interviews. The trap: two people share a salary, so “skip two rows” gives the wrong person.',
 ['employees'], "SELECT DISTINCT salary\nFROM employees\nORDER BY salary DESC\nLIMIT 1 OFFSET 2;",
 ['Salaries sorted: 180, 150, 150, 120, 90, 70.', 'DISTINCT removes the repeated 150: 180, 150, 120, 90, 70.', 'OFFSET 2 skips two values.', 'The third highest salary is 120.'],
 'Leaving out DISTINCT. The answer becomes 150, which is the second highest.',
 'Now do it per department.', 'DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC), then filter rank = 3.',
 'For the 2nd highest salary, what is OFFSET?', ['0', '1', '2'], 1, 'Skip one value, take the next.')

lesson(8, 'A bug in the app tries to save an order for customer 99, who doesn’t exist. Without a rule, you now have an order nobody owns. With a foreign key, the database says no.',
 ['customers'], "CREATE TABLE orders (\n  id INTEGER PRIMARY KEY,\n  customer_id INTEGER NOT NULL\n    REFERENCES customers(id),\n  amount INTEGER CHECK (amount > 0)\n);\nINSERT INTO orders VALUES (105, 99, 200);\n-- ERROR: FOREIGN KEY constraint failed",
 ['PRIMARY KEY: no two orders share an id.', 'REFERENCES: the customer must exist.', 'CHECK: a negative amount is refused.', 'These hold even when the app code has a bug.'],
 'Relying only on validation in the app. Scripts, admin tools and second services skip it.',
 'Primary key vs unique key?', 'One primary key per table and it can’t be NULL. A table can have many unique keys, and they usually allow NULL.',
 'What happens to orders when a customer is deleted, with ON DELETE CASCADE?', ['Delete is refused', 'Their orders are deleted too', 'customer_id becomes NULL'], 1, 'CASCADE passes the delete down to child rows.', run='')

lesson(9, 'Finding “Fatima” in a 10-million-row table without an index is like reading a whole book to find one word. An index is the page at the back of the book.',
 ['employees'], "CREATE INDEX idx_emp_dept_salary\n  ON employees (dept, salary);\n\n-- can use the index\nSELECT * FROM employees WHERE dept = 'Eng';\nSELECT * FROM employees WHERE dept = 'Eng' AND salary > 100;\n\n-- usually can't\nSELECT * FROM employees WHERE salary > 100;",
 ['The index is sorted by dept, then by salary inside each dept.', 'Knowing the dept lets the database jump to that block.', 'Knowing only the salary doesn’t help: matching rows are scattered across depts.', 'This is called the leftmost prefix rule.'],
 'Adding an index on every column. Each one makes every INSERT and UPDATE slower.',
 'Why didn’t the database use my index?', 'Common reasons: a function on the column, a leading % in LIKE, the wrong column order, or a table so small a scan is cheaper.',
 'Index on (dept, salary). Which query benefits least?', ['WHERE dept = …', 'WHERE salary = …', 'WHERE dept = … AND salary = …'], 1, 'It skips the leftmost column.', run='')

lesson(10, 'A page takes 8 seconds. Guessing wastes a day. EXPLAIN asks the database, “How are you going to run this?”',
 ['orders'], "EXPLAIN QUERY PLAN\nSELECT * FROM orders WHERE customer_id = 1;\n-- SCAN orders            (reads every row)\n\nCREATE INDEX idx_o_cust ON orders(customer_id);\n-- SEARCH orders USING INDEX idx_o_cust (customer_id=?)",
 ['SCAN means every row is read.', 'SEARCH … USING INDEX means it jumps to the matching rows.', 'This output is from SQLite. Postgres says Seq Scan and Index Scan.', 'EXPLAIN ANALYZE in Postgres also runs the query and shows real times.'],
 'Running EXPLAIN ANALYZE on an UPDATE or DELETE. It really changes the data. Wrap it in a transaction and roll back.',
 'What do you look for first?', 'A full scan on a big table, and a large gap between estimated and actual rows.',
 'SCAN on a 6-row table is…', ['always a bug', 'fine', 'impossible'], 1, 'For tiny tables, reading everything is the cheapest plan.', run='')

lesson(11, 'Every order row stores the customer’s city. Neha moves to Pune. You update one order and forget two. Now your data says she lives in two places.',
 ['customers'], "-- messy: the city is repeated on every order\norders_bad(id, customer_name, customer_city, amount)\n\n-- clean: each fact lives once\ncustomers(id, name, city)\norders(id, customer_id, amount)",
 ['1NF: one value per cell, no lists such as “250,400”.', '2NF: every column depends on the whole key.', '3NF: no column depends on another non-key column.', 'City depends on the customer, so it belongs in customers.'],
 'Normalising so far that one screen needs ten joins. Copy data on purpose when reads matter more, and keep the copy in sync.',
 'When would you denormalise?', 'Read-heavy screens and reports, or when you must keep history, such as the price at the time of the order.',
 'Should an order store the price paid, even though the menu has a price?', ['No, it repeats data', 'Yes, it is a different fact'], 1, 'The menu price can change. What the customer paid must not.', run='')

lesson(12, 'You send ₹500 to a friend. The app takes it from you, then crashes before giving it to them. A transaction means both steps happen or neither does.',
 ['employees'], "BEGIN;\nUPDATE employees SET salary = salary - 10 WHERE id = 1;\nUPDATE employees SET salary = salary + 10 WHERE id = 6;\nCOMMIT;   -- or ROLLBACK to undo both\n",
 ['Atomicity: all or nothing.', 'Consistency: rules such as CHECK still hold afterwards.', 'Isolation: others don’t see a half-done transfer.', 'Durability: once committed, it survives a power cut.'],
 'Calling an outside API (email, payment) inside a transaction. Locks stay held while you wait, and a rollback can’t unsend an email.',
 'How is durability achieved?', 'The change is written to a log on disk (the write-ahead log) before the commit returns.',
 'The second UPDATE fails and you ROLLBACK. Asha’s salary is…', ['170', '180', '190'], 1, 'Rollback undoes the first update too.', run='')

lesson(13, 'Two cashiers check the same stock at the same moment. Both see “1 left”. Both sell it. Isolation levels decide how much one transaction can see of another.',
 [], "Time  Transaction A               Transaction B\n t1   BEGIN                        BEGIN\n t2   SELECT stock  → 1\n t3                                SELECT stock  → 1\n t4   UPDATE stock = 0; COMMIT\n t5                                UPDATE stock = 0; COMMIT\n      two sales, one item",
 ['Dirty read: seeing uncommitted data. Read committed stops it.', 'Non-repeatable read: a row changes between two reads. Repeatable read stops it.', 'Phantom: new rows appear in your range. Serializable stops it.', 'Here, fix with SELECT … FOR UPDATE, or UPDATE … SET stock = stock - 1 WHERE stock > 0.'],
 'Assuming a transaction alone prevents this. At the default level it often doesn’t.',
 'What is the default in Postgres and MySQL?', 'Postgres: read committed. MySQL InnoDB: repeatable read.',
 'Which level behaves as if transactions ran one after another?', ['Read committed', 'Repeatable read', 'Serializable'], 2, 'Serializable is the strictest, and you must be ready to retry.', run='')

lesson(14, 'Two people in a narrow corridor, each waiting for the other to step back. Neither moves. That is a deadlock.',
 [], "Transaction A                 Transaction B\nUPDATE acct 1  (locks 1)\n                              UPDATE acct 2  (locks 2)\nUPDATE acct 2  (waits for B)\n                              UPDATE acct 1  (waits for A)\n-- the database kills one of them",
 ['Each holds one lock and wants the other’s.', 'The database notices the circle and aborts one transaction.', 'Your app should retry it.', 'Prevent it: always lock in the same order, for example the lower id first.'],
 'Holding a transaction open while waiting for user input.',
 'Optimistic vs pessimistic locking?', 'Pessimistic locks the row first. Optimistic checks a version number at write time and retries if it changed.',
 'Both transactions update account 1 first, then 2. Result?', ['Deadlock', 'One simply waits for the other'], 1, 'Same order means no circle.', run='')

lesson(15, 'You merge customer names and staff names into one mailing list. Do you want the same name twice?',
 ['customers', 'employees'], "SELECT city AS place FROM customers\nUNION\nSELECT dept FROM employees;",
 ['UNION stacks the two results.', 'It then removes duplicates: Bengaluru and Eng appear once each.', 'UNION ALL would return all 9 rows.', 'Removing duplicates costs extra work.'],
 'Using UNION by habit when duplicates are impossible or wanted.',
 'What must the two SELECTs share?', 'The same number of columns, with compatible types. Names come from the first SELECT.',
 'How many rows does UNION ALL give here?', ['4', '6', '9'], 2, '3 customers plus 6 employees.')

lesson(16, 'Three commands that all “remove things”, and picking the wrong one is how people end up in an incident report.',
 ['orders'], "DELETE FROM orders WHERE amount < 200;  -- chosen rows\nTRUNCATE TABLE orders;                  -- every row, fast\nDROP TABLE orders;                      -- the table itself",
 ['DELETE takes a WHERE and can be rolled back.', 'TRUNCATE empties the table without going row by row.', 'DROP removes rows, structure and indexes.', 'Whether TRUNCATE can be rolled back depends on the database: Postgres yes, MySQL no.'],
 'Running DELETE without WHERE. Run it as a SELECT first and check the count.',
 'How would you delete 50 million rows safely?', 'In small batches, so locks are short and the log doesn’t blow up.',
 'Which one keeps the empty table?', ['DROP', 'TRUNCATE'], 1, 'DROP removes the table itself.', run='')

lesson(17, 'Instagram doesn’t jump to “page 500”. It remembers the last post you saw and loads what comes after it.',
 ['orders'], "-- page 2 the slow way\nSELECT * FROM orders ORDER BY id DESC LIMIT 2 OFFSET 2;\n\n-- page 2 the fast way: last id seen was 103\nSELECT * FROM orders WHERE id < 103\nORDER BY id DESC LIMIT 2;",
 ['OFFSET 100000 reads 100,000 rows and throws them away.', 'Keyset uses the index to jump straight to id < 103.', 'If a new order arrives, OFFSET shifts and repeats a row. Keyset doesn’t.', 'The trade-off: no jumping to an arbitrary page number.'],
 'Sorting by a column that isn’t unique, such as created_at alone. Add id as a tie-breaker.',
 'When is OFFSET fine?', 'Small tables and admin screens where people want page numbers.',
 'Which stays fast on page 10,000?', ['OFFSET', 'Keyset'], 1, 'Keyset does the same small amount of work on every page.', run='SELECT * FROM orders WHERE id < 103 ORDER BY id DESC LIMIT 2')

lesson(18, 'The boss opens the same sales report all day. It takes 30 seconds each time. A view saves the query. A materialized view saves the answer.',
 ['orders'], "CREATE VIEW sales AS\nSELECT customer_id, SUM(amount) AS total\nFROM orders GROUP BY customer_id;\n\nSELECT * FROM sales;\n\n-- Postgres: store the answer\n-- CREATE MATERIALIZED VIEW sales_mv AS …\n-- REFRESH MATERIALIZED VIEW sales_mv;",
 ['A view stores no data. It runs its query every time.', 'A materialized view stores rows on disk.', 'It is fast to read but goes stale until refreshed.', 'SQLite, used for this example, has views only.'],
 'Expecting a normal view to make a slow query faster. It doesn’t.',
 'How do you refresh without blocking readers?', 'In Postgres, REFRESH MATERIALIZED VIEW CONCURRENTLY, which needs a unique index.',
 'A new order arrives. Which shows it at once?', ['View', 'Materialized view'], 0, 'A view reads the live tables.', run='SELECT customer_id, SUM(amount) AS total FROM orders GROUP BY customer_id')

lesson(19, 'Your page lists orders with customer names. It works with 4 orders on your laptop. With 3,000 in production it fires 3,001 queries and crawls.',
 ['customers', 'orders'], "-- N+1: one query, then one per order\nSELECT * FROM orders;\nSELECT name FROM customers WHERE id = 1;\nSELECT name FROM customers WHERE id = 1;\nSELECT name FROM customers WHERE id = 2;\n…\n\n-- fix: ask once\nSELECT o.id, c.name, o.amount\nFROM orders o JOIN customers c ON c.id = o.customer_id\nORDER BY o.id;",
 ['Each query has a network round trip.', 'The work grows with the number of rows.', 'A JOIN, or one IN (…) query, does it in one or two trips.', 'ORMs cause this quietly when you read a relation inside a loop.'],
 'Fixing it with a cache instead of fixing the query.',
 'How would you detect it?', 'Count queries per request in logs or a tracing tool. A count that grows with the data is the sign.',
 '50 posts, each loading its author separately. Total queries?', ['2', '50', '51'], 2, 'One for the posts, then 50 for authors.',
 run='SELECT o.id, c.name, o.amount FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.id')

assert len(L) == 20
out = pathlib.Path(__file__).resolve().parents[2] / 'public/content/rich-sql.js'
out.write_text('/* Built by content-src/rich/sql.py. Don\'t edit by hand. */\n(window.RICH7 = window.RICH7 || {}).sql = ' + json.dumps(L, ensure_ascii=False) + ';\n')
print('wrote', len(L), 'lessons')
for n in (0,1,2,4,6,7,15,19): print(n, L[n]['result']['rows'])
