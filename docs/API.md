# REST API Reference

This document describes the endpoints currently declared by the Spring Boot controllers and security configuration.

## Base URL

- Direct backend: `http://localhost:8080`
- Through the Docker frontend's Nginx proxy: `http://localhost/api` (Nginx removes the `/api` prefix before forwarding)
- Through the Vite development proxy: `http://localhost:5173/api` (Vite removes the `/api` prefix before forwarding)

Unless stated otherwise, examples below use the direct backend base URL.

## Authentication

Protected endpoints expect a JWT access token in the HTTP Authorization header:

```http
Authorization: Bearer <JWT_TOKEN>
```

Register and login are public. Passwords are hashed with BCrypt by the backend. The application defines two roles:

- `USER`
- `ADMIN`

A successful login returns a token in the standard API response wrapper. Use that token for subsequent protected requests.

## Response conventions

Controllers generally wrap successful response data in a `GlobalResponse` object. Endpoints that delete resources may return `204 No Content`.

## Authentication and users

Base path: `/auth/v1`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/v1/register` | Public | Create a USER account |
| POST | `/auth/v1/login` | Public | Authenticate and return a JWT |
| GET | `/auth/v1` | ADMIN | List client summaries |
| GET | `/auth/v1/{id}` | USER or ADMIN | Get a client by ID |
| PUT | `/auth/v1/{id}` | USER or ADMIN, own account enforced by controller | Update own profile |
| PATCH | `/auth/v1/{id}/role` | ADMIN | Change a client's role |
| DELETE | `/auth/v1/{id}` | ADMIN | Delete a client |

### Register

`POST /auth/v1/register`

```json
{
  "username": "sampleuser",
  "password": "change_this_password"
}
```

The password must contain at least 8 characters. New accounts are assigned the `USER` role by the service.

### Login

`POST /auth/v1/login`

```json
{
  "username": "sampleuser",
  "password": "change_this_password"
}
```

The response contains the generated JWT. Store it securely on the client and send it as a Bearer token for protected routes.

## Products

Base path: `/products/v1`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/products/v1?page=0&size=5` | Public | List products using pagination |
| GET | `/products/v1/{id}` | Public | Get one product |
| GET | `/products/v1/Category/{text}` | Public | List products in a category |
| GET | `/products/v1/search/{text}` | USER or ADMIN | Search products |
| POST | `/products/v1` | ADMIN | Create a product |
| PUT | `/products/v1/{id}` | ADMIN | Update a product |
| DELETE | `/products/v1/{id}` | ADMIN | Delete a product |

### Create product

`POST /products/v1`

```json
{
  "name": "Wireless Headphones",
  "description": "Over-ear wireless headphones with noise isolation",
  "stock": 25,
  "category": "Electronics",
  "price": 79.99,
  "images": [
    "https://example.com/headphones-front.jpg"
  ]
}
```

The product name must be 3–50 characters, description 10–200 characters, stock must be zero or greater, and price must be positive.

## Cart

Base path: `/carts/v1`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/carts/v1` | USER or ADMIN | Add a product to a client's cart |
| GET | `/carts/v1/{clientId}` | USER or ADMIN | List cart entries for a client |
| GET | `/carts/v1/{clientId}/count` | USER or ADMIN | Count cart entries for a client |
| DELETE | `/carts/v1/{cartEntryId}` | USER or ADMIN | Delete a cart entry by its ID |

### Add to cart

`POST /carts/v1`

```json
{
  "client": "CLIENT_UUID",
  "product": "PRODUCT_UUID"
}
```

The service rejects a duplicate client/product pair. Use actual UUID values returned by the API.

## Orders

Base path: `/orders/v1`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/orders/v1` | USER or ADMIN | Create an order |
| GET | `/orders/v1` | ADMIN | List all orders |
| GET | `/orders/v1/{id}` | USER or ADMIN | Get an order by ID |
| GET | `/orders/v1/{clientId}/All` | USER or ADMIN | List orders for a client |
| PUT | `/orders/v1/{id}/confirm` | ADMIN | Confirm a pending order |
| PUT | `/orders/v1/{id}/status` | ADMIN | Update order status |
| PUT | `/orders/v1/{id}/cancel` | USER or ADMIN | Cancel an eligible order |
| DELETE | `/orders/v1/{id}` | ADMIN | Delete an order |

### Create order

`POST /orders/v1`

```json
{
  "user": "CLIENT_UUID",
  "products": [
    { "id": "PRODUCT_UUID" },
    { "id": "PRODUCT_UUID" }
  ]
}
```

Repeated product IDs represent quantity. The service checks available stock, decreases stock, calculates the total, and creates the order with status `PENDING`.

### Update order status

`PUT /orders/v1/{id}/status`

```json
{
  "status": "SHIPPED"
}
```

The value must match an enum constant in the backend's `OrderStatus` enum.

### Order cancellation

`PUT /orders/v1/{id}/cancel`

The service permits cancellation while an order is `PENDING` or `CONFIRMED`. It restores the ordered quantities to product stock and changes the status to `CANCELLED`.

## Important implementation notes

- This reference reflects controller mappings and the current Spring Security request matchers; it is not a substitute for runtime API tests.
- Some routes permit any authenticated user with the listed role but the controller/service may not enforce ownership of the requested client, cart, or order. Verify and strengthen resource-ownership checks before production use.
- Product search currently requires authentication, while product listing, detail, and category routes are public.
- No payment endpoint or payment provider integration is currently declared in these controllers.
