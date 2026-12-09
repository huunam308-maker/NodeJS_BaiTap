
const http = require("node:http");

const products = [
    { id: 1, name: "Laptop Dell", price: 15000000, category: "electronics" },
    { id: 2, name: "iPhone 15", price: 20000000, category: "electronics" },
    { id: 3, name: "Ban phim co", price: 800000, category: "accessories" },
    { id: 4, name: "Chuot khong day", price: 350000, category: "accessories" },
    { id: 5, name: "Tai nghe Bluetooth", price: 1200000, category: "electronics" }
];

function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
    const parsedUrl = new URL(req.url, "http://localhost");
    const pathname = parsedUrl.pathname;
    const method = req.method;

    // Lay danh sach san pham
    if (method === "GET" && pathname === "/products") {
        let result = [...products];

        const category = parsedUrl.searchParams.get("category");
        const maxPrice = parsedUrl.searchParams.get("maxPrice");

        if (category) {
            result = result.filter(
                p => p.category === category
            );
        }

        if (maxPrice !== null) {
            const price = Number(maxPrice);

            if (!Number.isFinite(price) || price < 0) {
                return sendJSON(res, 400, {
                    message: "Gia khong hop le"
                });
            }

            result = result.filter(p => p.price <= price);
        }

        return sendJSON(res, 200, {
            total: result.length,
            data: result
        });
    }

    // Lay san pham theo ID
    if (method === "GET" && pathname.startsWith("/products/")) {
        const id = Number(pathname.split("/")[2]);

        if (!Number.isInteger(id) || id <= 0) {
            return sendJSON(res, 400, {
                message: "ID khong hop le"
            });
        }

        const product = products.find(p => p.id === id);

        if (!product) {
            return sendJSON(res, 404, {
                message: "Khong tim thay san pham"
            });
        }

        return sendJSON(res, 200, {
            data: product
        });
    }

    // Thong ke san pham
    if (method === "GET" && pathname === "/stats") {
        const totalProducts = products.length;

        const totalValue = products.reduce(
            (sum, p) => sum + p.price, 0
        );

        const averagePrice = totalValue / totalProducts;

        return sendJSON(res, 200, {
            totalProducts,
            totalValue,
            averagePrice
        });
    }

    // Route khong ton tai
    return sendJSON(res, 404, {
        message: "Route khong ton tai"
    });
});

server.listen(3000, () => {
    console.log("Product Server dang chay tai http://localhost:3000");
});
