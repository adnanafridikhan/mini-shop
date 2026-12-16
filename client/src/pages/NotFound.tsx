import { Link } from "react-router";

export default function NotFound() {
  return (
    <section>
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500">This address does not exist.</p>
      <Link to="/" className="mt-4 inline-block text-indigo-600 hover:underline">
        Go to the homepage
      </Link>
    </section>
  );
}
