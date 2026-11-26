import { redirect } from "next/navigation";
import { isOwner } from "@/lib/auth";
import { LoginForm } from "@/components/alchemist/LoginForm";
import "../styles.css";

export default async function AlchemistLogin() { if (await isOwner()) redirect("/alchemist"); return <main className="alchemist-shell"><section className="login-card"><p className="alchemy-kicker">Purple Aurora / private</p><h1>The alchemist’s room.</h1><p>This dashboard is protected. It is never linked from the public experience.</p><LoginForm/></section></main>; }
