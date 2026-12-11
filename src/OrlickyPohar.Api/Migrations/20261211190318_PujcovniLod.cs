using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OrlickyPohar.Api.Migrations
{
    /// <inheritdoc />
    public partial class PujcovniLod : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Pujcovni",
                table: "Lode",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PujcovniZmenenoV",
                table: "Lode",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "PujcovniZmenilId",
                table: "Lode",
                type: "uuid",
                nullable: true);

            // <b>Databázová pojistka</b> (konzilium půjčovní lodi, ZAVER bod 5):
            // k půjčovní lodi nevznikne trvalá vazba ani stálý klíč, ať zápis
            // přijde odkudkoli, i mimo aplikaci. Řádek lodi se čte FOR SHARE:
            // souběžné zapnutí značky pak počká, než vazba dojde, a zapnutí
            // ji uvidí a odmítne se — místo aby se oba zápisy minuly.
            // Role 4 je Fanoušek, jediná, kterou půjčovní loď snese.
            migrationBuilder.Sql("""
                CREATE FUNCTION pujcovni_bez_vazby() RETURNS trigger LANGUAGE plpgsql AS $$
                DECLARE pujcovni boolean;
                BEGIN
                    IF NEW."Role" = 4 THEN RETURN NEW; END IF;
                    SELECT "Pujcovni" INTO pujcovni FROM "Lode" WHERE "Id" = NEW."LodId" FOR SHARE;
                    IF pujcovni THEN
                        RAISE EXCEPTION 'Půjčovní loď % nesmí mít trvalou vazbu (role %).', NEW."LodId", NEW."Role"
                            USING ERRCODE = 'check_violation', CONSTRAINT = 'pujcovni_bez_vazby';
                    END IF;
                    RETURN NEW;
                END $$;

                CREATE TRIGGER pujcovni_bez_vazby BEFORE INSERT OR UPDATE OF "Role", "LodId" ON "VazbyKLodim"
                    FOR EACH ROW EXECUTE FUNCTION pujcovni_bez_vazby();

                CREATE FUNCTION pujcovni_bez_staleho_klice() RETURNS trigger LANGUAGE plpgsql AS $$
                DECLARE pujcovni boolean;
                BEGIN
                    IF NEW."PlatiDo" IS NOT NULL OR NEW."OdebranV" IS NOT NULL THEN RETURN NEW; END IF;
                    SELECT "Pujcovni" INTO pujcovni FROM "Lode" WHERE "Id" = NEW."LodId" FOR SHARE;
                    IF pujcovni THEN
                        RAISE EXCEPTION 'Půjčovní loď % nesmí mít stálý klíč.', NEW."LodId"
                            USING ERRCODE = 'check_violation', CONSTRAINT = 'pujcovni_bez_staleho_klice';
                    END IF;
                    RETURN NEW;
                END $$;

                CREATE TRIGGER pujcovni_bez_staleho_klice
                    BEFORE INSERT OR UPDATE OF "PlatiDo", "OdebranV", "LodId" ON "Klice"
                    FOR EACH ROW EXECUTE FUNCTION pujcovni_bez_staleho_klice();

                CREATE FUNCTION pujcovni_az_po_uklidu() RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN
                    IF NEW."Pujcovni" AND NOT OLD."Pujcovni" AND (
                        EXISTS (SELECT 1 FROM "VazbyKLodim" WHERE "LodId" = NEW."Id" AND "Role" <> 4)
                        OR EXISTS (SELECT 1 FROM "Klice" WHERE "LodId" = NEW."Id"
                                   AND "PlatiDo" IS NULL AND "OdebranV" IS NULL)) THEN
                        RAISE EXCEPTION 'Loď % má trvalé vazby nebo stálé klíče; značka až po úklidu.', NEW."Id"
                            USING ERRCODE = 'check_violation', CONSTRAINT = 'pujcovni_az_po_uklidu';
                    END IF;
                    RETURN NEW;
                END $$;

                CREATE TRIGGER pujcovni_az_po_uklidu BEFORE UPDATE OF "Pujcovni" ON "Lode"
                    FOR EACH ROW EXECUTE FUNCTION pujcovni_az_po_uklidu();
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP TRIGGER IF EXISTS pujcovni_az_po_uklidu ON "Lode";
                DROP FUNCTION IF EXISTS pujcovni_az_po_uklidu();
                DROP TRIGGER IF EXISTS pujcovni_bez_staleho_klice ON "Klice";
                DROP FUNCTION IF EXISTS pujcovni_bez_staleho_klice();
                DROP TRIGGER IF EXISTS pujcovni_bez_vazby ON "VazbyKLodim";
                DROP FUNCTION IF EXISTS pujcovni_bez_vazby();
                """);

            migrationBuilder.DropColumn(
                name: "Pujcovni",
                table: "Lode");

            migrationBuilder.DropColumn(
                name: "PujcovniZmenenoV",
                table: "Lode");

            migrationBuilder.DropColumn(
                name: "PujcovniZmenilId",
                table: "Lode");
        }
    }
}
