import { FormButton } from '@/components/form/Button';
import Image from 'next/image';

export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center text-center p-10">
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(1000px_600px_at_50%_30%,rgba(201,162,39,.12),transparent_65%)]" />

      <div className="animate-fade-up max-w-140 flex flex-col items-center gap-4.5 relative z-1">
        <Image
          src="/logo.png"
          alt="Storyweaver"
          width={80}
          height={80}
          className="w-20 h-20 rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,.5)]"
        />

        <h1 className="text-[clamp(36px,5vw,54px)] leading-none text-vg-gold-light tracking-[.04em] [text-shadow:0_2px_30px_rgba(0,0,0,.6)]">
          Contos e Cantos de Vilgard
        </h1>

        <p className="text-[15px] font-medium text-vg-text-dim italic mx-0 mb-0 -mt-1.5">
          Onde a Esperança e o Medo decidem o destino dos aventureiros.
        </p>

        <FormButton
          link
          href="/tables"
          variant="primary"
          size="lg"
          rightIcon="mingcute:play-line"
        >
          Iniciar
        </FormButton>
      </div>
    </div>
  );
}
