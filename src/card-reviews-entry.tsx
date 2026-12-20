import { createRoot } from "react-dom/client";
import { BlogGrid } from "./card-reviews/blog-grid";
import { blogCategories } from "./card-reviews/blog-grid-data";
import { accountCategories, accountPosts } from "./card-reviews/bank-accounts-data";
import "./card-reviews/review-shell.css";
import { SiteBreadcrumb } from "./components/ui/breadcrumb";
import { mountArcTabs } from "./arc-tabs-mount";

const root = document.querySelector<HTMLElement>("#card-reviews-root");

// /bank-accounts reuses the same grid, with its own posts and wording.
if (root?.dataset.section === "bank-accounts") {
  createRoot(root).render(
    <>
      <SiteBreadcrumb items={[{ label: "Bank accounts" }]} />
      <BlogGrid
        eyebrow="Savings, salary and premium banking"
        title="Bank accounts"
        description="Independent notes by Abhishek Meena on bank accounts in India: what they ask you to keep, what they charge, and which perks you actually get."
        posts={accountPosts}
        categories={accountCategories}
        getHref={(post) => "/bank-accounts/" + post.id}
      />
    </>,
  );
} else if (root) {
  createRoot(root).render(
    <>
      <SiteBreadcrumb items={[{ label: "Card reviews" }]} />
      <BlogGrid
        eyebrow="Reviews and guides"
        title="Card reviews"
        description="Independent notes by Abhishek Meena on rewards, fees and the fine print that decides whether a card deserves space in your wallet."
        categories={blogCategories}
        getHref={(post) => "/card-reviews/" + post.id}
      />
    </>,
  );
}

// The navbar uses the uiarc tabs too; sharing this bundle keeps React to one copy on the page.
mountArcTabs();
