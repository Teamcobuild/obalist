import Button from "../components/Button";
import MobileOnly from "../components/MobileOnly";

export default function Home() {
  return (
    <MobileOnly>
      <div className="flex flex-1 flex-col items-center justify-center">
        <h1 className="text-4xl font-bold">Welcome to ObaList!</h1>
        <p className="mt-2 text-lg">
          Obalist helps you plan, track, and stay on budget across every market
          run.
        </p>
        <Button />
      </div>
    </MobileOnly>
  );
}
