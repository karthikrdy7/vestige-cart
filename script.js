
let products = [];
let cart = [];

function addProduct() {

    let name = document.getElementById("name").value;
    let price = Number(document.getElementById("price").value);
    let photo = document.getElementById("photo").files[0];

    if (!name || price <= 0 || !photo) {
        alert("Please enter all product details!");
        return;
    }

    let reader = new FileReader();

    reader.onload = function() {

        let product = {
            id: Date.now(),
            name: name,
            price: price,
            image: reader.result
        };

        products.push(product);

        displayProducts();

        document.getElementById("name").value = "";
        document.getElementById("price").value = "";
        document.getElementById("photo").value = "";
    };

    reader.readAsDataURL(photo);
}

function displayProducts() {

    let output = document.getElementById("products");

    output.innerHTML = "";

    products.forEach(product => {

        output.innerHTML += `
            <div class="product">
                <img src="${product.image}">
                <h3>${product.name}</h3>
                <p>₹${product.price}</p>
                <button onclick="addToCart(${product.id})">
                    Add to Cart
                </button>
            </div>
        `;
    });
}

function addToCart(id) {

    let item = cart.find(p => p.id === id);

    if (item) {
        item.quantity++;
    } else {
        let product = products.find(p => p.id === id);

        cart.push({
            ...product,
            quantity: 1
        });
    }

    displayCart();
}

function changeQuantity(id, amount) {

    let item = cart.find(p => p.id === id);

    item.quantity += amount;

    if (item.quantity <= 0) {
        cart = cart.filter(p => p.id !== id);
    }

    displayCart();
}

function displayCart() {

    let output = document.getElementById("cart");
    let total = 0;

    output.innerHTML = "";

    cart.forEach(item => {

        total += item.price * item.quantity;

        output.innerHTML += `
            <div class="cart-item">
                <span>${item.name} - ₹${item.price}</span>

                <div>
                    <button onclick="changeQuantity(${item.id}, -1)">-</button>

                    ${item.quantity}

                    <button onclick="changeQuantity(${item.id}, 1)">+</button>
                </div>
            </div>
        `;
    });

    document.getElementById("total").innerText = total;
}
