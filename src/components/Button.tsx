// this line extends the native button attributes to make it useable anywhere
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export default function Button({ children, className = '', ...props }: ButtonProps) {
   return(
     <div>
        <button className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-6 rounded">
            Click Me!
        </button>
    </div>
   )
}