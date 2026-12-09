
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = 3000;
const DATA_FILE = path.join(__dirname, "todos.json");

function readTodos() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, "[]");
    }

    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveTodos(todos) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 4));
}

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
}

function getBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                reject(new Error("JSON khong hop le"));
            }
        });

        req.on("error", reject);
    });
}

function validateTodo(title, completed, priority) {
    if (typeof title !== "string" || title.trim() === "") {
        return "Title khong duoc de trong";
    }

    if (typeof completed !== "boolean") {
        return "Completed phai la true hoac false";
    }

    if (!["low", "medium", "high"].includes(priority)) {
        return "Priority khong hop le";
    }

    return null;
}

const server = http.createServer(async (req, res) => {
    try {
        const url = new URL(req.url, "http://localhost");
        const pathname = url.pathname;
        const method = req.method;

        // GET /todos
        if (method === "GET" && pathname === "/todos") {
            const todos = readTodos();

            return sendJSON(res, 200, {
                total: todos.length,
                data: todos
            });
        }

        // GET /todos/completed-true
        if (method === "GET" && pathname === "/todos/completed-true") {
            const todos = readTodos();

            const result = todos.filter(
                todo => todo.completed === true
            );

            return sendJSON(res, 200, {
                total: result.length,
                data: result
            });
        }

        // GET /todos/:id
        const match = pathname.match(/^\/todos\/(\d+)$/);

        if (method === "GET" && match) {
            const id = Number(match[1]);
            const todos = readTodos();

            const todo = todos.find(item => item.id === id);

            if (!todo) {
                return sendJSON(res, 404, {
                    message: "Khong tim thay cong viec"
                });
            }

            return sendJSON(res, 200, {
                data: todo
            });
        }

        // POST /todos
        if (method === "POST" && pathname === "/todos") {
            const body = await getBody(req);

            const title = body.title;
            const completed = body.completed ?? false;
            const priority = body.priority ?? "medium";

            const error = validateTodo(title, completed, priority);

            if (error) {
                return sendJSON(res, 400, {
                    message: error
                });
            }

            const todos = readTodos();

            const newId = todos.length > 0
                ? Math.max(...todos.map(todo => todo.id)) + 1
                : 1;

            const newTodo = {
                id: newId,
                title: title.trim(),
                completed,
                priority
            };

            todos.push(newTodo);
            saveTodos(todos);

            return sendJSON(res, 201, {
                message: "Them cong viec thanh cong",
                data: newTodo
            });
        }

        // PUT /todos/:id
        if (method === "PUT" && match) {
            const id = Number(match[1]);
            const body = await getBody(req);

            const todos = readTodos();

            const index = todos.findIndex(todo => todo.id === id);

            if (index === -1) {
                return sendJSON(res, 404, {
                    message: "Khong tim thay cong viec"
                });
            }

            if (Object.keys(body).length === 0) {
                return sendJSON(res, 400, {
                    message: "Du lieu khong duoc de trong"
                });
            }

            const updatedTodo = {
                ...todos[index],
                ...body,
                id
            };

            const error = validateTodo(
                updatedTodo.title,
                updatedTodo.completed,
                updatedTodo.priority
            );

            if (error) {
                return sendJSON(res, 400, {
                    message: error
                });
            }

            updatedTodo.title = updatedTodo.title.trim();

            todos[index] = updatedTodo;
            saveTodos(todos);

            return sendJSON(res, 200, {
                message: "Cap nhat thanh cong",
                data: updatedTodo
            });
        }

        // DELETE /todos/:id
        if (method === "DELETE" && match) {
            const id = Number(match[1]);
            const todos = readTodos();

            const index = todos.findIndex(todo => todo.id === id);

            if (index === -1) {
                return sendJSON(res, 404, {
                    message: "Khong tim thay cong viec"
                });
            }

            const deletedTodo = todos.splice(index, 1)[0];

            saveTodos(todos);

            return sendJSON(res, 200, {
                message: "Xoa thanh cong",
                data: deletedTodo
            });
        }

        // GET /stats
        if (method === "GET" && pathname === "/stats") {
            const todos = readTodos();

            const total = todos.length;

            const completed = todos.filter(
                todo => todo.completed === true
            ).length;

            const incomplete = todos.filter(
                todo => todo.completed === false
            ).length;

            return sendJSON(res, 200, {
                total,
                completed,
                incomplete
            });
        }

        return sendJSON(res, 404, {
            message: "API khong ton tai"
        });

    } catch (error) {
        return sendJSON(res, 500, {
            message: error.message
        });
    }
});

server.listen(PORT, () => {
    console.log(`Todo Server dang chay tai http://localhost:${PORT}`);
});
