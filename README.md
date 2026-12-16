# DDS Expo work hub

A web app for DDS Expo that works on top of the **DDS CRM 2.0** boards in monday.com.

- **Admin:** dashboard, projects, new project with client search, clients, verify work, accounts, team, AI Works.
- **Employees:** their open tasks, a work submission form, their submissions and pay.

The app has no database of its own. It reads the monday boards, and writes every save straight back to Monday.

## Deploy on Vercel (about 10 minutes)

1. Put this folder in a **private GitHub repository** named `dds-crm-app`. You can push it with git, or upload the files on github.com with *Add file → Upload files*.
2. On vercel.com, choose **Add New → Project** and import that repository. Vercel detects Next.js by itself.
3. Before pressing Deploy, open **Environment Variables** and add these three:

   | Name | Value |
   | --- | --- |
   | `MONDAY_API_TOKEN` | Monday → your avatar → **Developers** → **My access tokens** → Copy |
   | `ADMIN_PASSWORD` | the password you will use to sign in as admin |
   | `AUTH_SECRET` | any long random text, at least 32 characters. It signs sign-ins and scrambles PINs. Don't change it later, or every PIN has to be set again. |

4. Press **Deploy**. Vercel gives you a link such as `dds-crm-app.vercel.app`.
5. Open the link and sign in as **Admin**.
6. Go to **Team**. Press **Make one** and then **Set** for each person, and send each employee the link and their 6-digit PIN.

## How it stays in step with Monday

- **Reading:** everyone shares one copy of the data for up to 10 minutes. A save refreshes the part it changed straight away. **Refresh from Monday** in the admin menu reloads everything.
- **Writing:** each save creates or changes the matching row in Monday.

  | In the app | Where it lands in Monday |
  | --- | --- |
  | New project | 3. Projects. The deliverables come from the product's list on 1. Catalog. |
  | Submitted work | 4. Work Log, in that person's group. |
  | Payments | 7. Payments & Accounts |
  | PINs | 5. Employees, as a scrambled value |
  | AI modules | 8. DDS Expo AI Works |

- **Two-way links** are set from one side only, and Monday fills in the other side. These are:
  - Client ↔ Projects
  - Work Log Deliverable ↔ Submitted work
- **Monday's daily limit:** the Basic plan allows 1,000 API calls a day, reset at 5:30 am IST. That limit is shared with the Claude sync. A busy day in the app uses about 600. If the limit is reached, the app says so and keeps the form filled.
- **Files:** work files up to 4 MB upload into the Work Log. Bigger videos go in as a Google Drive or YouTube link.

## Try it with sample data

```
npm install
MOCK_DATA=1 npm run dev
```

Then open http://localhost:3000.

- Admin password: `admin`
- Team members: any name with PIN `1234`

In this mode nothing is read from Monday and nothing is saved.

## Where things are

| Folder or file | What it holds |
| --- | --- |
| `lib/config.ts` | Board, group and column ids, plus status labels. Edit this if a column is deleted or replaced in Monday. |
| `lib/data.ts` | Reads from Monday, with caching |
| `lib/actions.ts` | Every save to Monday |
| `lib/metrics.ts` | Dashboard numbers |
| `app/admin/*` | Admin pages |
| `app/me/*` | Employee pages |
