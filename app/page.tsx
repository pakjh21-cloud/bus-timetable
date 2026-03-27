import { BusPlayground } from "@/components/bus-playground";

export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50">
      <section className="mx-auto flex w-full max-w-7xl flex-col px-6 py-12 lg:px-10 lg:py-16">
        <BusPlayground />
      </section>
    </main>
  );
}
