"use client";

export default function AppPage() {
  return (
    <div className="flex-1 flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-card border mx-auto mb-4 flex items-center justify-center">
          <span className="text-4xl">💬</span>
        </div>
        <h2 className="text-xl font-semibold text-foreground mb-2">
          Bem-vindo ao Sender
        </h2>
        <p className="text-muted-foreground text-sm max-w-xs">
          Selecione um servidor na barra lateral ou crie um novo para começar a
          conversar.
        </p>
      </div>
    </div>
  );
}
