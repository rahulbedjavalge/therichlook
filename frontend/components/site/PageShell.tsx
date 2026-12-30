import Header from './Header';
import Footer from './Footer';

/** Header, main area and footer. Wrap every page in this. */
export default function PageShell({
  children,
  overlay,
}: {
  children: React.ReactNode;
  /** Set when the page opens with a dark, full-width picture under the header. */
  overlay?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header overlay={overlay} />
      <main id="main" className="page-in flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
