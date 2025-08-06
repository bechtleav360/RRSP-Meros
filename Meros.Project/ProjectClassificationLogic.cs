namespace Meros.Project;

public static class ProjectClassificationLogic
{
    public static void Start(SchemaBuilder sb)
    {
        if (sb.NotDefined(MethodBase.GetCurrentMethod()))
        {
            sb.Include<ProjectClassificationItemEntity>()
                .WithSave(ProjectClassificationItemOperation.Save)
                .WithDelete(ProjectClassificationItemOperation.Delete)
                .WithVirtualMList(c => c.Answers, a => a.ClassificationItem)
                .WithQuery(() => e => new
                {
                    Entity = e,
                    e.Id,
                    e.Number,
                    e.Title
                });

            sb.Include<ProjectClassificationEntity>()                  
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Project,
                      e.Classification,
                  });

            ProjectClassificationGraph.Register();

            sb.Include<ProjectArtifactGroupEntity>()
                  .WithSave(ProjectArtifactGroupOperation.Save)
                  .WithDelete(ProjectArtifactGroupOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.Name
                  });

            sb.Include<ProjectArtifactEntity>()
                  .WithSave(ProjectArtifactOperation.Save)
                  .WithDelete(ProjectArtifactOperation.Delete)
                  .WithQuery(() => e => new
                  {
                      Entity = e,
                      e.Id,
                      e.ArtifactGroup,
                      e.Artifact
                  });
        }
    }


    public class ProjectClassificationGraph : Graph<ProjectClassificationEntity>
    {
        public static void Register()
        {
            new Execute(ProjectClassificationOperation.Save)
            {
                CanBeNew = true,
                CanBeModified = true,
                Execute = (e, _) => 
                {
                    e.Project.InDB().UnsafeUpdatePart(e => e).Set(p => p.ClassificationType, p => e.Classification).Execute();
                },
            }.Register();

            new Delete(ProjectClassificationOperation.Delete)
            {
                Delete = (e, _) => { e.Delete(); },
            }.Register();
        }
    }

    public static void CreateProjectClassificationItems()
    {
        new ProjectClassificationItemEntity
        {
            Number = 1,
            Title = "Projektgovernance",
            Description = "Die Projektgovernance beschreibt die Führungs- und Entscheidungsstruktur Ihres Projekts. Je komplexer die Struktur, desto mehr formale Rollen und Gremien sind erforderlich.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "Einfache Projektstruktur", Description = "Eine überschaubare Hierarchie mit wenigen Beteiligten. Die Entscheidungswege sind kurz und direkt. Beispiel: Erstellung einer Informationsbroschüre - Ein Auftraggeber gibt den Auftrag, eine Projektleitung koordiniert, und 2-3 Teammitglieder erstellen die Inhalte."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "Komplexere Projektstruktur", Description = "Mehrere Ebenen mit formalen Gremien für strategische Entscheidungen und operative Teilbereiche. Beispiel: Einführung einer neuen Software in einer Abteilung - Ein Lenkungsausschuss trifft strategische Entscheidungen, die Projektleitung koordiniert verschiedene Teilprojektleitungen (IT, Schulung, Prozesse)."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "Hoch komplexe Projektstruktur", Description = "Vielschichtige Organisation mit spezialisierten Rollen und umfassenden Unterstützungsstrukturen. Beispiel: Digitalisierung einer gesamten Behörde - Entscheidungsgremium auf Leitungsebene, Lenkungsausschuss, Gesamtprojektleitung, mehrere Teilprojektleitungen, Arbeitspaketverantwortliche, Projektbüro für administrative Unterstützung."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 2,
            Title = "Anzahl der Projektteammitglieder",
            Description = "Die Teamgröße beeinflusst direkt die Koordinationskomplexität. Mehr Teammitglieder bedeuten mehr Kommunikationswege und Abstimmungsbedarf.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "≤ 5 Personen", Description = "Kleines, überschaubares Team mit direkter Kommunikation zwischen allen Beteiligten. Beispiel: Entwicklung einer einfachen Datenbank - 1 Projektleiter, 1 Programmierer, 2 Fachbereichsvertreter, 1 Tester."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "6 bis 19 Personen", Description = "Mittelgroßes Team, das bereits strukturierte Kommunikation und klare Rollen erfordert. Beispiel: Reorganisation einer Abteilung - 1 Projektleiter, 3 Teilprojektleiter, 8 Fachexperten aus verschiedenen Bereichen, 4 Vertreter der betroffenen Mitarbeiter."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "≥ 20 Personen", Description = "Großes Team mit hohem Koordinationsaufwand und formalen Kommunikationsstrukturen. Beispiel: Einführung eines neuen IT-Systems behördenweit - 25+ Personen aus verschiedenen Abteilungen, IT-Dienstleistern, Schulungsanbietern und Fachbereichen."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 3,
            Title = "Beteiligte Akteure",
            Description = "Diese Metrik bewertet die Vielfalt und Anzahl der beteiligten Organisationen und Stellen. Externe Partner erhöhen die Komplexität erheblich.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "Nur interne Akteure", Description = "Alle Beteiligten gehören zur gleichen Organisation mit ähnlichen Arbeitsweisen und Zielen. Beispiel: Überarbeitung eines internen Handbuchs - Nur Mitarbeiter aus verschiedenen Referaten einer Behörde."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "Mehrere interne Akteure oder externe Dienstleister", Description = "Zusammenarbeit über Abteilungsgrenzen hinweg oder erste externe Partner. Beispiel: Entwicklung einer Fachanwendung - Interne IT-Abteilung, Fachabteilung und ein externer Softwareentwickler."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "Viele interne und externe Akteure", Description = "Komplexes Netzwerk verschiedener Organisationen mit unterschiedlichen Interessen und Arbeitsweisen. Beispiel: Aufbau einer neuen digitalen Infrastruktur - Mehrere Behörden, verschiedene IT-Dienstleister, Beratungsunternehmen, Hardware-Lieferanten und Compliance-Prüfer."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 4,
            Title = "Projektdauer",
            Description = "Die Projektlaufzeit beeinflusst das Risiko von Änderungen, die Mitarbeiterbindung und den Planungsaufwand.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "< 3 Monate", Description = "Kurze, intensive Projekte mit überschaubaren Risiken und geringen Änderungswahrscheinlichkeiten. Beispiel: Erstellung einer Präsentation für eine Konferenz - 6 Wochen Vorbereitung."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "3 bis 12 Monate", Description = "Mittelfristige Projekte, die bereits systematisches Projektmanagement und regelmäßige Anpassungen erfordern. Beispiel: Implementierung eines neuen Buchungssystems - 8 Monate von Planung bis Go-Live."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "> 1 Jahr", Description = "Langfristige Projekte mit hohen Änderungsrisiken und komplexem Ressourcenmanagement. Beispiel: Komplette Modernisierung der IT-Infrastruktur - 2,5 Jahre mit mehreren Migrationsphasen."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 5,
            Title = "Strategischer Beitrag",
            Description = "Der strategische Beitrag zeigt, wie wichtig das Projekt für die Organisation ist und welche Aufmerksamkeit es erhält.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "Fachstrategie", Description = "Das Projekt unterstützt spezifische fachliche Ziele einer Abteilung oder eines Bereichs. Beispiel: Optimierung des Genehmigungsverfahrens in der Bauabteilung - verbessert die Effizienz in einem Fachbereich."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "Behördenstrategie", Description = "Das Projekt trägt zu übergeordneten Zielen der gesamten Organisation bei. Beispiel: Einführung eines einheitlichen Dokumentenmanagementsystems - unterstützt die digitale Transformation der gesamten Behörde."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "Hohe politische Aufmerksamkeit", Description = "Das Projekt steht im öffentlichen Fokus und ist Teil wichtiger politischer Initiativen. Beispiel: Aufbau einer nationalen Forschungsdatenbank - Teil der Digitalisierungsstrategie der Bundesregierung mit Medienberichterstattung."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 6,
            Title = "Erfahrungswert",
            Description = "Diese Metrik bewertet, wie vertraut die Organisation mit ähnlichen Projekten ist und wie klar die Anforderungen definiert sind.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "Routine", Description = "Die Organisation hat bereits mehrfach ähnliche Projekte durchgeführt und verfügt über bewährte Prozesse. Beispiel: Jährliche Aktualisierung der Behörden-Website - etablierter Prozess mit bekannten Arbeitsschritten."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "Potenzial/Teils bekannt", Description = "Einige Erfahrungen sind vorhanden, aber das Projekt erfordert neue Ansätze oder hat unbekannte Elemente. Beispiel: Migration zu einer neuen Version einer bereits genutzten Software - Grundlagen bekannt, aber neue Funktionen zu berücksichtigen."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "Neuartig", Description = "Völlig neues Terrain für die Organisation ohne vergleichbare Vorerfahrungen. Beispiel: Erste Implementierung von Künstlicher Intelligenz in Verwaltungsprozessen - keine organisationsinternen Erfahrungen, unklare technische und rechtliche Anforderungen."},
                ]
        }.Save();

        new ProjectClassificationItemEntity
        {
            Number = 7,
            Title = "Gesamtkosten",
            Description = "Die Projektkosten bestimmen das finanzielle Risiko und den erforderlichen Grad der Kostenkontrolle und Genehmigungsverfahren.",
            Answers = [
                new ProjectClassificationAnswerEntity { Score = 1, Title = "< 500.000 €:", Description = "Überschaubare Kosten, die in der Regel innerhalb normaler Budgetzyklen genehmigt werden können. Beispiel: Anschaffung neuer Software-Lizenzen für eine Abteilung - 150.000 € für 50 Arbeitsplätze."},
                new ProjectClassificationAnswerEntity { Score = 2, Title = "500.000 € bis 10 Mio. €", Description = "Erhebliche Investitionen, die spezielle Genehmigungsverfahren und engmaschige Kostenkontrolle erfordern. Beispiel: Modernisierung der Netzwerkinfrastruktur eines Standorts - 2,5 Mio. € für Hardware, Software und Dienstleistungen."},
                new ProjectClassificationAnswerEntity { Score = 3, Title = "> 10 Mio. €", Description = "Große Investitionen mit erheblichem finanziellem Risiko und höchsten Anforderungen an Controlling und Governance. Beispiel: Neubau und Ausstattung eines digitalen Bürgerservicezentrums - 25 Mio. € für Gebäude, IT-Infrastruktur und Erstausstattung."},
                ]
        }.Save();
    }
}
