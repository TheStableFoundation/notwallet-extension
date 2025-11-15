import logo from "@assets/img/logo.svg";
import { motion } from "framer-motion";
import { useState } from "react";

// --- Utilities ---

// Encrypt data using WebCrypto AES-GCM
async function encryptData(secret: string, data: string) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "PBKDF2" },
    false,
    ["deriveKey"],
  );

  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const key = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"],
  );

  const encodedData = enc.encode(JSON.stringify(data));
  const encrypted = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encodedData,
  );

  return {
    salt: Array.from(salt),
    iv: Array.from(iv),
    cipher: Array.from(new Uint8Array(encrypted)),
  };
}
async function createSolanaWalletFromSeed(seed: string) {
  const { Keypair } = await import("@solana/web3.js");
  const bip39 = await import("bip39");
  const { derivePath } = await import("ed25519-hd-key");

  const seedBuffer = await bip39.mnemonicToSeed(seed);
  const path = `m/44'/501'/0'/0'`;
  const derivedSeed = derivePath(path, seedBuffer.toString("hex")).key;
  const keypair = Keypair.fromSeed(derivedSeed);

  return {
    publicKey: keypair.publicKey.toBase58(),
    secretKey: Array.from(keypair.secretKey),
  };
}

// ---------------- COMPONENTS -----------------

function HomeScreen({
  setMode,
}: {
  setMode: React.Dispatch<React.SetStateAction<string>>;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <motion.img
        src={logo}
        alt="NotWallet Logo"
        className="h-32 mb-6 opacity-90"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      />

      <motion.h1
        className="text-3xl font-semibold tracking-tight"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.6 }}
      >
        Welcome to NotWallet
      </motion.h1>

      <p className="text-gray-400 text-sm mt-2 max-w-xs">
        A minimal, secure and privacy-first crypto wallet built for the modern
        web.
      </p>

      <div className="w-full max-w-sm mt-10 space-y-3">
        <button
          className="w-full py-3 rounded-xl bg-white text-gray-900 font-medium shadow-md hover:bg-gray-200 transition-all"
          onClick={() => setMode("new")}
        >
          Get Started
        </button>

        <button
          className="w-full py-3 rounded-xl bg-gray-800 border border-gray-700 text-gray-200 font-medium hover:bg-gray-700 transition-all"
          onClick={() => setMode("import")}
        >
          I already have a wallet
        </button>

        <a
          href="https://notwallet.eu"
          target="_blank"
          rel="noopener noreferrer"
          className="block mt-4 text-gray-400 text-sm hover:text-gray-200"
        >
          Visit notwallet.eu
        </a>
      </div>
    </div>
  );
}

function NewWalletScreen({
  setMode,
}: {
  setMode: React.Dispatch<React.SetStateAction<string>>;
  setWalletData: React.Dispatch<React.SetStateAction<null>>;
}) {
  const seedWords = Array.from({ length: 12 }, (_, i) => ({
    index: i + 1,
    word: `word${i + 1}`,
  }));

  return (
    <div className="w-full max-w-sm text-center">
      <h2 className="text-xl font-semibold mb-4">Your Recovery Phrase</h2>
      <p className="text-gray-400 text-sm mb-6">
        Write these 12 words down in order and keep them somewhere safe.
      </p>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {seedWords.map((w) => (
          <div
            key={w.index}
            className="bg-gray-800 p-3 rounded-xl border border-gray-700 text-left"
          >
            <span className="text-gray-500 text-xs">{w.index}</span>
            <p className="text-gray-200 text-sm mt-1 select-all">{w.word}</p>
          </div>
        ))}
      </div>

      <button
        className="w-full py-3 rounded-xl bg-white text-gray-900 font-medium shadow-md hover:bg-gray-200 transition-all"
        onClick={async () => {
          const phrase = seedWords.map((w) => w.word).join(" ");
          const wallet = await createSolanaWalletFromSeed(phrase);
          console.log("New Wallet:", wallet);
        }}
      >
        Generate Wallet
      </button>

      <button
        className="w-full mt-4 text-gray-400 text-sm hover:text-gray-200"
        onClick={() => setMode("home")}
      >
        Back
      </button>
    </div>
  );
}

function ImportWalletScreen({
  setMode,
}: {
  setMode: React.Dispatch<React.SetStateAction<string>>;
  setWalletData: React.Dispatch<React.SetStateAction<null>>;
}) {
  const fields = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="w-full max-w-sm text-center">
      <h2 className="text-xl font-semibold mb-4">Import Your Wallet</h2>
      <p className="text-gray-400 text-sm mb-6">
        Enter your 12-word recovery phrase to restore your wallet.
      </p>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {fields.map((i) => (
          <input
            key={i}
            id={`seed-input-${i}`}
            type="text"
            placeholder={`Word ${i}`}
            className="bg-gray-800 p-3 rounded-xl border border-gray-700 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gray-500"
          />
        ))}
      </div>

      <button
        className="w-full py-3 rounded-xl bg-white text-gray-900 font-medium shadow-md hover:bg-gray-200 transition-all"
        onClick={async () => {
          const phrase = fields.map((i) => i).join(" ");

          const wallet = await createSolanaWalletFromSeed(phrase);
          console.log("Imported Wallet:", wallet);
        }}
      >
        Restore
      </button>

      <button
        className="w-full mt-4 text-gray-400 text-sm hover:text-gray-200"
        onClick={() => setMode("home")}
      >
        Back
      </button>
    </div>
  );
}

// ---------------- MAIN CONTAINER -----------------

export default function Onboarding() {
  const [mode, setMode] = useState("home");
  const [walletData, setWalletData] = useState(null);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center p-6 font-sans text-center overflow-hidden">
      <motion.div
        className="w-full flex justify-center"
        initial={false}
        animate={{ opacity: 1 }}
      >
        <motion.div
          key={mode}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="w-full flex justify-center"
        >
          {mode === "home" && <HomeScreen setMode={setMode} />}
          {mode === "new" && (
            <NewWalletScreen setMode={setMode} setWalletData={setWalletData} />
          )}
          {mode === "import" && (
            <ImportWalletScreen
              setMode={setMode}
              setWalletData={setWalletData}
            />
          )}
          {mode === "done" && (
            <div className="w-full max-w-sm text-center">
              <h2 className="text-xl font-semibold mb-4">Wallet Ready</h2>
              <p className="text-gray-400 text-sm mb-6">
                Your Solana wallet has been created successfully.
              </p>

              <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 break-all mb-6">
                <p className="text-gray-500 text-xs mb-1">Public Key</p>
                <p className="text-gray-200 text-sm">{}</p>
              </div>

              <button
                className="w-full py-3 rounded-xl bg-white text-gray-900 font-medium shadow-md hover:bg-gray-200 transition-all"
                onClick={() => setMode("home")}
              >
                Finish
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
