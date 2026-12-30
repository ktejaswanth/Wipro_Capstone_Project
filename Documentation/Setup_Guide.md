# Setup guide

How to run StockPilot on a Windows computer. All commands are PowerShell, run from the project
folder.

## 1. Install what you need

| Tool | Version | Check with |
|------|---------|------------|
| JDK | 17 or newer | `java -version` |
| Maven | 3.9 | `mvn -v` |
| Node.js | 20.19 or newer | `node -v` |
| MySQL | 8 | running on port 3306 |
| Kafka | 3.9 | running on port 9092 (Docker is the easiest way) |

## 2. Get the code

```powershell
git clone https://github.com/ktejaswanth/Wipro_Capstone_Project.git
```

```powershell
cd Wipro_Capstone_Project
```

## 3. Start Kafka (and MySQL if you need it)

```powershell
docker compose up -d
```

No MySQL installed? This starts one as well, on port 3308 with the password `root`:

```powershell
docker compose --profile mysql up -d
```

## 4. Start the backend

```powershell
.\scripts\start-all.ps1 -DbPassword "your-mysql-password"
```

The script builds the project, creates the signing secret on first use, starts the ten services and
waits for each. The databases and tables are created automatically.

| Option | Default | Use it when |
|--------|---------|-------------|
| `-DbUser` | `root` | you have a separate MySQL user |
| `-DbPassword` | `root` | your password differs |
| `-DbHost`, `-DbPort` | `localhost`, `3306` | MySQL is elsewhere (the compose one is `3308`) |
| `-DiscoveryPort` | `8761` | that port is taken |
| `-GatewayPort` | `8090` | that port is taken (then also set `GATEWAY_URL`, see step 5) |
| `-SkipBuild` | off | the code has not changed since the last start |

Logs are written to `.run\`. To stop everything:

```powershell
.\scripts\stop-all.ps1
```

## 5. Start the frontend

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5173>. If you changed the gateway port, set
`$env:GATEWAY_URL = "http://127.0.0.1:<port>"` before `npm run dev`.

## 6. Sign in for the first time

The database starts empty apart from three demo accounts.

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@stockpilot.local | Password@123 |
| Manager | manager@stockpilot.local | Password@123 |
| Employee | employee@stockpilot.local | Password@123 |

Then, as admin:

1. **Warehouses** – add a warehouse.
2. **Categories**, **Suppliers**, **Products** – add them. Give each product a reorder level.
3. **Inventory** or **Scan desk** – receive the first stock.

A person who registers themselves cannot sign in until you approve them on the **Team** page.

## Environment variables

Set these before `start-all.ps1` when the defaults do not suit you.

| Variable | Default | Meaning |
|----------|---------|---------|
| `JWT_SECRET` | generated into `.run\jwt-secret` | Signs sign-in tokens; 32 characters or more, same for all services |
| `SEED_DEMO_USERS` | `true` | Create the three demo accounts when there is no admin |
| `DEMO_PASSWORD` | `Password@123` | Password given to the demo accounts when they are created |
| `BIND_ADDRESS` | `127.0.0.1` | Address the services listen on; `0.0.0.0` opens them to the network |
| `KAFKA_BOOTSTRAP` | `localhost:9092` | Kafka address |

Keep `SEED_DEMO_USERS` on for a new installation: the demo admin is the first admin. To use your own
password, set `DEMO_PASSWORD` before the first start, or change it on the Profile page.

## Useful addresses

| What | Address |
|------|---------|
| Application | <http://localhost:5173> |
| API documentation (Swagger) | <http://localhost:8090/swagger-ui.html> |
| Service registry | <http://localhost:8761> |

## Running the tests

```powershell
mvn -f backend/pom.xml test
```

```powershell
npm --prefix frontend test
```

Stop the services first: a running service keeps its jar file locked, so a rebuild fails.

## Troubleshooting

| You see | Cause and fix |
|---------|---------------|
| `MySQL is not reachable` | Start MySQL, or pass the right `-DbPort` |
| `Kafka is not reachable` | `docker compose up -d` |
| `Port ... is already in use` | Run `stop-all.ps1`, or pass another port |
| A service does not start | Read `.run\<service>.log` |
| `Could not resolve placeholder 'JWT_SECRET'` | You started a service by hand; set `JWT_SECRET` |
| "Waiting for approval or deactivated" | An admin has to approve the account on the Team page |
| "Too many attempts" | Sign in and registration allow 30 requests a minute; wait |
| "Account locked" | Five wrong passwords; wait 15 minutes |
| Signed out after updating the project | The signing secret changed; sign in again |

## Before putting it on a server

This setup is for one computer. Before others can reach it: serve the built frontend
(`npm run build`) over HTTPS with `/api` forwarded to the gateway, use a MySQL user other than
`root`, change the demo passwords, and protect Kafka and Eureka from the network.
