# Komamon(駒モン)
A strategic board game inspired by Shogi, where pieces have unique abilities.

**Play Now:** [https://komamon.pages.dev/](https://komamon.pages.dev/)
![Image](https://github.com/user-attachments/assets/0f46a920-2aff-4745-ad5f-e8cdadd36e17)


## Installation

### Prerequisites

- [Bun](https://bun.sh/) installed
- [Supabase](https://supabase.com/) account
- [Cloudflare](https://www.cloudflare.com/) account (for deployment)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/komamon.git
cd komamon
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Set Up Supabase

#### Create a New Supabase Project

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Create a new project
3. Wait for the database to be provisioned

#### Run Database Migrations

Execute the SQL files in the `supabase/` directory:

1. In Supabase Dashboard, go to **SQL Editor**
2. Run `supabase/schema.sql` first (creates the `rooms` table)
3. Run `supabase/matchmaking.sql` second (creates the `matchmaking_queue` table)

#### Enable Realtime

1. Go to **Database** → **Replication**
2. Enable replication for the `rooms` table
3. Enable replication for the `matchmaking_queue` table

#### Get Your Credentials

1. Go to **Settings** → **API**
2. Copy your `Project URL` and `anon/public` key

### 4. Configure Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Run the Development Server

```bash
bun run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 6. Deploy to Cloudflare Pages

#### Via Cloudflare Dashboard

1. Push your code to a GitHub repository
2. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Pages**
3. Click **Create a project** → **Connect to Git**
4. Select your repository
5. Configure build settings:
   - **Build command**: `bun run build`
   - **Build output directory**: `dist`
   - **Root directory**: `/` (leave empty)
6. Add environment variables:
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key
7. Click **Save and Deploy**

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for learning or building your own games!

---

**Note**: This is an open-source project created for educational purposes and fun. Enjoy playing and learning!
