ALTER TABLE "Issue"
ADD COLUMN "title" TEXT NOT NULL DEFAULT '',
ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'issue',
ADD COLUMN "recommendation" TEXT NOT NULL DEFAULT '',
ADD COLUMN "evidenceQuestionId" INTEGER,
ADD COLUMN "approvedByName" TEXT;

UPDATE "Issue"
SET "title" = "detail"
WHERE "title" = '';

ALTER TABLE "Answer"
ADD COLUMN "commentCategory" TEXT,
ADD COLUMN "issueId" INTEGER;

ALTER TABLE "Issue"
ADD CONSTRAINT "Issue_evidenceQuestionId_fkey"
FOREIGN KEY ("evidenceQuestionId") REFERENCES "Question"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Answer"
ADD CONSTRAINT "Answer_issueId_fkey"
FOREIGN KEY ("issueId") REFERENCES "Issue"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
