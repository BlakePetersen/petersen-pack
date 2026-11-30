-- ABOUTME: Enables Row Level Security with a deny-all policy on every table
-- ABOUTME: Safe to apply whether or not the table is already protected

ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "AuditLog";
CREATE POLICY "deny_all" ON "AuditLog" FOR ALL USING (false);

ALTER TABLE "AvailabilitySlot" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "AvailabilitySlot";
CREATE POLICY "deny_all" ON "AvailabilitySlot" FOR ALL USING (false);

ALTER TABLE "BlogCategory" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogCategory";
CREATE POLICY "deny_all" ON "BlogCategory" FOR ALL USING (false);

ALTER TABLE "BlogPost" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogPost";
CREATE POLICY "deny_all" ON "BlogPost" FOR ALL USING (false);

ALTER TABLE "BlogPostCategory" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogPostCategory";
CREATE POLICY "deny_all" ON "BlogPostCategory" FOR ALL USING (false);

ALTER TABLE "BlogPostImage" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogPostImage";
CREATE POLICY "deny_all" ON "BlogPostImage" FOR ALL USING (false);

ALTER TABLE "BlogPostTag" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogPostTag";
CREATE POLICY "deny_all" ON "BlogPostTag" FOR ALL USING (false);

ALTER TABLE "BlogTag" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "BlogTag";
CREATE POLICY "deny_all" ON "BlogTag" FOR ALL USING (false);

ALTER TABLE "Booking" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Booking";
CREATE POLICY "deny_all" ON "Booking" FOR ALL USING (false);

ALTER TABLE "ChangeRequest" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ChangeRequest";
CREATE POLICY "deny_all" ON "ChangeRequest" FOR ALL USING (false);

ALTER TABLE "ClientGallery" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ClientGallery";
CREATE POLICY "deny_all" ON "ClientGallery" FOR ALL USING (false);

ALTER TABLE "ClientImage" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ClientImage";
CREATE POLICY "deny_all" ON "ClientImage" FOR ALL USING (false);

ALTER TABLE "Contract" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Contract";
CREATE POLICY "deny_all" ON "Contract" FOR ALL USING (false);

ALTER TABLE "ContractTemplate" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ContractTemplate";
CREATE POLICY "deny_all" ON "ContractTemplate" FOR ALL USING (false);

ALTER TABLE "ContractUsageRight" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ContractUsageRight";
CREATE POLICY "deny_all" ON "ContractUsageRight" FOR ALL USING (false);

ALTER TABLE "Faq" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Faq";
CREATE POLICY "deny_all" ON "Faq" FOR ALL USING (false);

ALTER TABLE "Gallery" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Gallery";
CREATE POLICY "deny_all" ON "Gallery" FOR ALL USING (false);

ALTER TABLE "GalleryPreference" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "GalleryPreference";
CREATE POLICY "deny_all" ON "GalleryPreference" FOR ALL USING (false);

ALTER TABLE "HeroSlide" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "HeroSlide";
CREATE POLICY "deny_all" ON "HeroSlide" FOR ALL USING (false);

ALTER TABLE "HomepageContent" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "HomepageContent";
CREATE POLICY "deny_all" ON "HomepageContent" FOR ALL USING (false);

ALTER TABLE "IdempotencyKey" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "IdempotencyKey";
CREATE POLICY "deny_all" ON "IdempotencyKey" FOR ALL USING (false);

ALTER TABLE "Image" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Image";
CREATE POLICY "deny_all" ON "Image" FOR ALL USING (false);

ALTER TABLE "InfoCard" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "InfoCard";
CREATE POLICY "deny_all" ON "InfoCard" FOR ALL USING (false);

ALTER TABLE "Inquiry" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Inquiry";
CREATE POLICY "deny_all" ON "Inquiry" FOR ALL USING (false);

ALTER TABLE "Payment" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Payment";
CREATE POLICY "deny_all" ON "Payment" FOR ALL USING (false);

ALTER TABLE "PreviewToken" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "PreviewToken";
CREATE POLICY "deny_all" ON "PreviewToken" FOR ALL USING (false);

ALTER TABLE "PricingAddOn" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "PricingAddOn";
CREATE POLICY "deny_all" ON "PricingAddOn" FOR ALL USING (false);

ALTER TABLE "PricingCategory" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "PricingCategory";
CREATE POLICY "deny_all" ON "PricingCategory" FOR ALL USING (false);

ALTER TABLE "PricingPackage" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "PricingPackage";
CREATE POLICY "deny_all" ON "PricingPackage" FOR ALL USING (false);

ALTER TABLE "ProcessStep" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ProcessStep";
CREATE POLICY "deny_all" ON "ProcessStep" FOR ALL USING (false);

ALTER TABLE "RetouchRequest" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "RetouchRequest";
CREATE POLICY "deny_all" ON "RetouchRequest" FOR ALL USING (false);

ALTER TABLE "Service" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Service";
CREATE POLICY "deny_all" ON "Service" FOR ALL USING (false);

ALTER TABLE "ServiceImage" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ServiceImage";
CREATE POLICY "deny_all" ON "ServiceImage" FOR ALL USING (false);

ALTER TABLE "ServiceInfoCard" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ServiceInfoCard";
CREATE POLICY "deny_all" ON "ServiceInfoCard" FOR ALL USING (false);

ALTER TABLE "ServiceProcessStep" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "ServiceProcessStep";
CREATE POLICY "deny_all" ON "ServiceProcessStep" FOR ALL USING (false);

ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Session";
CREATE POLICY "deny_all" ON "Session" FOR ALL USING (false);

ALTER TABLE "Testimonial" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "Testimonial";
CREATE POLICY "deny_all" ON "Testimonial" FOR ALL USING (false);

ALTER TABLE "UsageRight" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "UsageRight";
CREATE POLICY "deny_all" ON "UsageRight" FOR ALL USING (false);

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "User";
CREATE POLICY "deny_all" ON "User" FOR ALL USING (false);

ALTER TABLE "WebhookEvent" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "WebhookEvent";
CREATE POLICY "deny_all" ON "WebhookEvent" FOR ALL USING (false);

ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deny_all" ON "_prisma_migrations";
CREATE POLICY "deny_all" ON "_prisma_migrations" FOR ALL USING (false);
