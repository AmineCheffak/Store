# Store — Architecture & UML Documentation

This document explains the current implementation of the Store application. The diagrams are based on the Java entities, controllers, services, repositories, and security configuration in the repository. They describe the code that exists today, not planned features.

## 1. Project overview

Store is a full-stack e-commerce application:

- **Frontend:** React 19, JavaScript, Vite, Tailwind CSS and Material UI.
- **Backend:** Java 21, Spring Boot 3.4.5, Spring MVC.
- **Persistence:** Spring Data JPA, Hibernate and MariaDB.
- **Security:** Spring Security, JWT bearer tokens and BCrypt password hashing.
- **Deployment:** Docker Compose; Nginx serves the built frontend and proxies API requests to Spring Boot.

The main business capabilities are customer registration and login, product browsing and administration, cart management, order creation, and order-status management. The current code does not implement an online payment provider.

## 2. Architecture and responsibility of each layer

The application follows a layered architecture. Each layer has a focused responsibility:

| Layer | Package / technology | Responsibility |
|---|---|---|
| Presentation | React pages, components, hooks, contexts | Displays the interface, collects user input and calls the API |
| HTTP entry point | `http` controllers | Maps HTTP requests to application operations and returns HTTP responses |
| Business logic | `service` | Applies business rules such as stock checks, order totals and cancellation |
| Data access | `repository` | Reads and writes entities through Spring Data JPA |
| Domain model | `entities` | Represents Client, Product, Cart and Order |
| Security | `Config` | Validates JWTs and applies authentication/role rules |
| Persistence | Hibernate / MariaDB | Maps entities to relational tables and stores application data |

### High-level component diagram

```mermaid
flowchart TD
    U[Customer / Administrator] --> UI[React Frontend]
    UI -->|HTTP / JSON + Bearer JWT| NX[Nginx reverse proxy]
    NX --> API[Spring Boot REST API]
    API --> SEC[Spring Security + JwtAuthFilter]
    SEC --> CTRL[REST Controllers]
    CTRL --> SVC[Service Layer]
    SVC --> REPO[Spring Data Repositories]
    REPO --> ORM[Hibernate / JPA]
    ORM --> DB[(MariaDB)]
```

**Request path:** a user action in React triggers an HTTP request. In Docker, Nginx forwards the API request to Spring Boot. Spring Security checks the request; the controller delegates business work to a service; the service uses repositories; JPA/Hibernate communicates with MariaDB. The response returns through the same path.

### Backend package map

- `Config`: `SecurityConfig`, `JwtAuthFilter`, `JwtHelper`.
- `dto`: request/response objects such as `CreateOrder`, `CreateCart`, `OrderResponse`.
- `entities`: JPA domain objects.
- `http`: `AuthController`, `ProductController`, `CartController`, `OrderController`.
- `service`: client, product, cart and order business operations.
- `repository`: Spring Data repositories.
- `response`: shared response and exception classes.

## 3. UML class diagram

The diagram focuses on the persisted domain model and its relationships. It intentionally omits getters, setters and framework-generated methods.

```mermaid
classDiagram
    class Client {
      +UUID id
      +String username
      +String firstName
      +String lastName
      +String Email
      +int age
      +String addras
      +String Avatar
      +String phone
      +Date DateCreate
      +String password
      +Role role
    }
    class Product {
      +UUID Id
      +String Name
      +String Description
      +int Stock
      +String Category
      +double Price
      +String STATUS
      +List~String~ images
    }
    class Cart {
      +UUID id
      +Client client
      +Product product
    }
    class Order {
      +UUID id
      +Date createdAt
      +List~Product~ products
      +Client client
      +Double totalPrice
      +String status
    }
    class Role {
      <<enumeration>>
      USER
      ADMIN
    }
    class OrderStatus {
      <<enumeration>>
      PENDING
      CONFIRMED
      SHIPPED
      DELIVERED
    }
    Client --> Role : role
    Client "1" --> "0..*" Cart : owns
    Product "1" --> "0..*" Cart : appears in
    Client "1" --> "0..*" Order : places
    Order "0..*" --> "1..*" Product : contains
    Product "1" --> "0..*" ProductImage : image collection
    class ProductImage {
      <<JPA element collection>>
      String image_url
    }
    note for Cart "Unique constraint on client_id + product_id"
    note for Order "Products are stored through order_products join table"
```

### Relationship explanations

- One **Client** can have multiple cart entries and multiple orders.
- Each **Cart** row references one client and one product. A database unique constraint prevents the same product from appearing twice as separate cart rows for the same client.
- An **Order** belongs to one client and references products through the `order_products` many-to-many join table.
- Product image URLs are stored as an element collection in `product_images`; they are not a separate Product entity.
- The order entity stores a list of Product references. The current model does not have a dedicated OrderItem entity or a quantity column. Repeated product references are used to represent quantity, and the response mapper groups them to calculate a displayed quantity.

## 4. Sequence diagrams

### 4.1 User login and JWT authentication

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as React Frontend
    participant AC as AuthController
    participant CS as ClientService
    participant AM as AuthenticationManager
    participant Repo as ClientRepository
    participant JWT as JwtHelper

    User->>React: Enter username and password
    React->>AC: POST /auth/v1/login
    AC->>CS: login(request)
    CS->>AM: authenticate(credentials)
    AM->>Repo: Load user by username
    Repo-->>AM: Client / UserDetails
    AM-->>CS: Authentication result
    CS->>Repo: Find client by username
    Repo-->>CS: Client
    CS->>JWT: Generate token (userId, role)
    JWT-->>CS: JWT
    CS-->>AC: Login response containing token
    AC-->>React: HTTP response
    React-->>User: Login result
```

For later protected requests, the frontend sends `Authorization: Bearer <token>`. `JwtAuthFilter` extracts and validates the token, loads the user through `UserDetailsService`, and places the authenticated principal and authorities in Spring Security's `SecurityContext`. The authorization rules then check the required role.

### 4.2 Add a product to the cart

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant React as React Frontend
    participant Filter as Spring Security / JWT Filter
    participant CC as CartController
    participant CS as CartService
    participant CR as CartRepository
    participant ClientRepo as ClientRepository
    participant ProductRepo as ProductRepository
    participant DB as MariaDB

    Customer->>React: Click Add to cart
    React->>Filter: POST /carts/v1 + Bearer JWT + client/product IDs
    Filter->>Filter: Validate token and authorities
    Filter->>CC: Continue authenticated request
    CC->>CS: Create(CreateCart)
    CS->>ProductRepo: findById(productId)
    ProductRepo->>DB: SELECT product
    DB-->>ProductRepo: Product
    CS->>ClientRepo: findById(clientId)
    ClientRepo->>DB: SELECT client
    DB-->>ClientRepo: Client
    CS->>CR: existsByClientIdAndProductId(...)
    CR->>DB: Check duplicate pair
    DB-->>CR: exists / does not exist
    alt Product already in cart
        CS-->>CC: ResourceAlreadyExists
        CC-->>React: Error response
    else New cart entry
        CS->>CR: save(cart)
        CR->>DB: INSERT cart row
        DB-->>CR: Saved row
        CR-->>CS: Cart
        CS-->>CC: CartResponse
        CC-->>React: 201 Created
        React-->>Customer: Updated cart UI
    end
```

### 4.3 Create an order — the key business workflow

The request body contains a client UUID and a list of product UUIDs. If the same product ID appears more than once, the service counts those occurrences as the requested quantity.

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant React as React Frontend
    participant Filter as JWT / Security Filter
    participant OC as OrderController
    participant OS as OrderService
    participant ClientRepo as ClientRepository
    participant ProductRepo as ProductRepository
    participant OrderRepo as OrderRepository
    participant DB as MariaDB

    Customer->>React: Confirm order
    React->>Filter: POST /orders/v1 + JWT + CreateOrder
    Filter->>OC: Authenticated request
    OC->>OS: CreateOneOrder(request)
    OS->>ClientRepo: findById(userId)
    ClientRepo->>DB: SELECT client
    DB-->>ClientRepo: Client
    OS->>OS: Group product IDs and count quantities
    loop For each distinct product ID
        OS->>ProductRepo: findById(productId)
        ProductRepo->>DB: SELECT product
        DB-->>ProductRepo: Product
        OS->>OS: Compare stock with requested quantity
        alt Stock is insufficient
            OS-->>OC: Throw business exception
            OC-->>React: Error response
        else Stock is sufficient
            OS->>OS: Decrease stock
            OS->>OS: Add product reference quantity times
            OS->>OS: Add unit price to total quantity times
        end
    end
    OS->>ProductRepo: saveAll(updatedProducts)
    ProductRepo->>DB: UPDATE product stock
    OS->>OS: Build Order (client, products, total, PENDING, date)
    OS->>OrderRepo: save(order)
    OrderRepo->>DB: INSERT order + order_products links
    DB-->>OrderRepo: Saved Order
    OrderRepo-->>OS: Order
    OS-->>OC: Order
    OC-->>React: 201 Created
    React-->>Customer: Order confirmation
```

**Important:** `CreateOneOrder` is marked `@Transactional`. The stock updates and order persistence are intended to participate in one database transaction. If an exception occurs, Spring rolls back the transaction under the normal runtime-exception rollback rules.

### 4.4 Cancel an order

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as React Frontend
    participant OC as OrderController
    participant OS as OrderService
    participant OR as OrderRepository
    participant PR as ProductRepository
    participant DB as MariaDB

    User->>React: Cancel order
    React->>OC: PUT /orders/v1/{id}/cancel + JWT
    OC->>OS: cancelOrder(id)
    OS->>OR: findById(id)
    OR->>DB: SELECT order and products
    DB-->>OR: Order
    OR-->>OS: Order
    OS->>OS: Check status is PENDING or CONFIRMED
    alt Order cannot be cancelled
        OS-->>OC: Business exception
        OC-->>React: Error response
    else Cancellation allowed
        loop For each product reference in order
            OS->>OS: Increase product stock by one
        end
        OS->>PR: saveAll(products)
        PR->>DB: UPDATE product stock
        OS->>OS: Set status to CANCELLED
        OS->>OR: save(order)
        OR->>DB: UPDATE order
        OS-->>OC: Updated order
        OC-->>React: 200 OK
    end
```

## 5. Activity diagram — customer purchase

```mermaid
flowchart TD
    A([Start]) --> B[Open store]
    B --> C[Browse / search products]
    C --> D[Select product]
    D --> E[Add product to cart]
    E --> F{Authenticated?}
    F -- No --> G[Register or login]
    G --> H[Return to cart]
    F -- Yes --> H
    H --> I[Review cart]
    I --> J[Submit order request]
    J --> K[Backend loads client and products]
    K --> L[Group repeated product IDs]
    L --> M{Enough stock for every product?}
    M -- No --> N[Return insufficient-stock error]
    N --> I
    M -- Yes --> O[Decrease product stock]
    O --> P[Calculate order total]
    P --> Q[Save order with PENDING status]
    Q --> R[Return created order]
    R --> S[Customer sees order confirmation]
    S --> T([End])
```

This activity describes the current order-creation logic. It does not include payment because no payment gateway or payment endpoint is implemented in the inspected code.

## 6. Data Flow Diagrams (DFD)

### DFD Level 0 — Context diagram

The whole Store system is represented as one process. The external entities are the customer and the administrator.

```mermaid
flowchart LR
    C[Customer] -->|Registration, login, product queries, cart actions, order request| S((Store E-Commerce System))
    S -->|Products, authentication result, cart data, order result| C
    A[Administrator] -->|Product management, client management, order decisions| S
    S -->|Client summaries, products, orders, operation results| A
    S <--> |Read / write application records| DB[(MariaDB)]
```

### DFD Level 1 — Main processes and data stores

```mermaid
flowchart TB
    Customer[Customer]
    Admin[Administrator]
    P1((1. Authentication and users))
    P2((2. Product catalog))
    P3((3. Cart management))
    P4((4. Order management))
    D1[(D1 Clients)]
    D2[(D2 Products)]
    D3[(D3 Cart)]
    D4[(D4 Orders)]
    D5[(D5 Order products)]
    D6[(D6 Product images)]

    Customer -->|Credentials / profile data| P1
    P1 -->|JWT / profile response| Customer
    P1 <--> D1

    Customer -->|Browse / search request| P2
    Admin -->|Create / update / delete product| P2
    P2 -->|Product results| Customer
    P2 <--> D2
    P2 <--> D6

    Customer -->|Client ID + product ID| P3
    P3 -->|Cart response / count| Customer
    P3 <--> D1
    P3 <--> D2
    P3 <--> D3

    Customer -->|Client ID + list of product IDs| P4
    Admin -->|Confirm / change status / delete| P4
    P4 -->|Order result / history| Customer
    P4 -->|Order list / status result| Admin
    P4 <--> D1
    P4 <--> D2
    P4 <--> D4
    P4 <--> D5
```

### Data stores

| Data store | Main information |
|---|---|
| `clients` | Account profile, password hash and role |
| `Products` | Product details, price, category, stock and status |
| `product_images` | Image URLs linked to products |
| `cart` | Client/product associations |
| `orders` | Order owner, creation date, total and status |
| `order_products` | Many-to-many links between orders and products |

## 7. Security and roles

- Registration and login are public endpoints.
- Passwords are encoded using BCrypt; plaintext passwords should never be stored.
- A successful login returns a JWT. Protected requests carry it in the `Authorization: Bearer` header.
- The JWT filter validates the token and loads the user's authorities.
- `USER` and `ADMIN` are the two application roles.
- Product browsing is public for list, detail and category endpoints; product search requires authentication; product creation, update and deletion require ADMIN.
- Administrative client and order operations require ADMIN according to the security matchers.

**Authorization caveat to address before production:** some cart and order endpoints authorize by role but do not visibly verify that the authenticated user owns the client/order ID supplied in the request. A role check is not the same as a resource-ownership check. Enforce ownership in the service/controller before exposing these endpoints publicly.

## 8. Current implementation notes and limitations

These are useful to know during a project presentation because they distinguish implemented behavior from future improvements:

1. **No online payment integration:** creating an order does not charge a customer or confirm a payment.
2. **Order quantity representation:** repeated Product references represent quantity. A dedicated `OrderItem` entity with `quantity` and `unitPrice` would be a clearer model for a production store.
3. **Order status mismatch:** the `OrderStatus` enum contains `PENDING`, `CONFIRMED`, `SHIPPED`, and `DELIVERED`, while cancellation writes the string `CANCELLED`. The cancellation state should be added to the enum or status handling should be made consistent.
4. **Ownership checks:** verify that a user can only read/cancel their own orders and read/delete their own cart entries. ADMIN can have broader access.
5. **Inventory concurrency:** consider optimistic/pessimistic locking or an atomic stock update to prevent concurrent orders from overselling the same stock.
6. **Cart and order lifecycle:** the inspected order-creation service receives product IDs directly; it does not itself convert the saved cart into an order or clear the cart.
7. **Testing:** add service and integration tests for duplicate cart entries, repeated product IDs, insufficient stock, cancellation/restocking, authorization and concurrent orders.

## 9. How to explain the project in a defense

A concise presentation can follow this order:

1. **Need:** an online store where customers can browse products, maintain a cart and place orders, while administrators manage products and orders.
2. **Architecture:** React handles the user interface; Spring Boot exposes REST endpoints; services contain business rules; repositories access MariaDB through JPA/Hibernate.
3. **Security:** BCrypt protects stored passwords; JWT authenticates later requests; Spring Security applies USER/ADMIN permissions.
4. **Core business example:** when an order is created, the backend groups product IDs, checks stock, updates inventory, calculates the total and saves the order in a transaction.
5. **Data model:** Client, Product, Cart and Order are the core entities, with join/collection tables for order products and product images.
6. **Honest scope:** explain that payment integration is not part of the current implementation and identify ownership, order-item and inventory-concurrency improvements as future work.

## 10. Useful source files

- `Spring/src/main/java/com/amine/ecommerce/entities/`
- `Spring/src/main/java/com/amine/ecommerce/http/`
- `Spring/src/main/java/com/amine/ecommerce/service/`
- `Spring/src/main/java/com/amine/ecommerce/repository/`
- `Spring/src/main/java/com/amine/ecommerce/Config/SecurityConfig.java`
- `Spring/src/main/java/com/amine/ecommerce/Config/JwtAuthFilter.java`
- `docs/API.md`
