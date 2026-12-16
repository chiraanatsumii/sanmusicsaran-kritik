// Ganti dengan Project URL dan anon/publishable key dari Supabase project-mu.
      const SUPABASE_URL = "https://YOUR_PROJECT_ID.supabase.co";
      const SUPABASE_ANON_KEY = "PASTE_SUPABASE_ANON_KEY_HERE";
      const TABLE_NAME = "saran_kritik";
      const MAX_ENTRIES = 100;

      const form = document.querySelector("#feedback-form");
      const usernameInput = document.querySelector("#username");
      const typeInput = document.querySelector("#feedback-type");
      const messageInput = document.querySelector("#message");
      const count = document.querySelector("#char-count");
      const formStatus = document.querySelector("#form-status");
      const submitButton = document.querySelector("#submit-button");
      const feedStatus = document.querySelector("#feed-status");
      const entriesContainer = document.querySelector("#entries");
      const entryCount = document.querySelector("#entry-count");
      const filterInput = document.querySelector("#filter-type");
      const refreshButton = document.querySelector("#refresh-button");
      let feedbackItems = [];

      function isSupabaseConfigured() {
        return /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL) &&
          !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
          SUPABASE_ANON_KEY.length > 20 &&
          !SUPABASE_ANON_KEY.includes("PASTE_");
      }

      function supabaseHeaders(extra = {}) {
        return {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          ...extra,
        };
      }

      async function responseError(response) {
        let detail = "";
        try {
          const body = await response.json();
          detail = body.message || body.details || body.hint || "";
        } catch {
          // Use the HTTP status when the server does not return a JSON error.
        }
        return new Error(detail || `Server merespons dengan status ${response.status}.`);
      }

      function renderEntries() {
        const selectedType = filterInput.value;
        const visibleItems = feedbackItems.filter((item) =>
          selectedType === "Semua" || item.jenis === selectedType
        );

        entryCount.textContent = String(feedbackItems.length);
        entriesContainer.replaceChildren();

        if (!visibleItems.length) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          const icon = document.createElement("div");
          icon.className = "empty-icon";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = "✳";
          const title = document.createElement("strong");
          title.textContent = feedbackItems.length ? "Belum ada masukan di kategori ini." : "Belum ada masukan.";
          const copy = document.createElement("p");
          copy.textContent = feedbackItems.length ? "Pilih kategori lain untuk melihat masukan." : "Jadilah orang pertama yang berbagi pendapat.";
          empty.append(icon, title, copy);
          entriesContainer.append(empty);
          return;
        }

        for (const item of visibleItems) {
          const article = document.createElement("article");
          article.className = "entry";

          const top = document.createElement("div");
          top.className = "entry-top";
          const author = document.createElement("div");
          author.className = "author";
          const avatar = document.createElement("span");
          avatar.className = "avatar";
          avatar.setAttribute("aria-hidden", "true");
          avatar.textContent = item.nama.trim().charAt(0) || "?";
          const name = document.createElement("span");
          name.textContent = item.nama;
          author.append(avatar, name);

          const badge = document.createElement("span");
          badge.className = `badge${item.jenis === "Kritik" ? " kritik" : ""}`;
          badge.textContent = item.jenis;
          const actions = document.createElement("div");
          actions.className = "entry-actions";
          actions.append(badge);
          const deleteButton = document.createElement("button");
          deleteButton.className = "delete-button";
          deleteButton.type = "button";
          deleteButton.dataset.deleteId = String(item.id);
          deleteButton.setAttribute("aria-label", `Hapus masukan dari ${item.nama}`);
          deleteButton.textContent = "Hapus";
          actions.append(deleteButton);
          top.append(author, actions);
          article.append(top);

          const date = new Date(item.created_at);
          if (!Number.isNaN(date.getTime())) {
            const time = document.createElement("time");
            time.dateTime = date.toISOString();
            time.textContent = date.toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            });
            article.append(time);
          }

          const message = document.createElement("p");
          message.className = "entry-message";
          message.textContent = item.pesan;
          article.append(message);
          entriesContainer.append(article);
        }
      }

      async function loadFeedback() {
        if (!isSupabaseConfigured()) {
          feedStatus.textContent = "Hubungkan Supabase: isi Project URL dan anon key di bagian konfigurasi file ini.";
          return;
        }

        feedStatus.textContent = "Memuat masukan...";
        refreshButton.disabled = true;
        try {
          const url = new URL(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${TABLE_NAME}`);
          url.searchParams.set("select", "id,nama,jenis,pesan,created_at");
          url.searchParams.set("order", "created_at.desc");
          url.searchParams.set("limit", String(MAX_ENTRIES));
          const response = await fetch(url, { headers: supabaseHeaders() });
          if (!response.ok) throw await responseError(response);

          const items = await response.json();
          if (!Array.isArray(items)) throw new Error("Format daftar masukan tidak sesuai.");
          feedbackItems = items.filter((item) =>
            item &&
            typeof item.nama === "string" &&
            typeof item.jenis === "string" &&
            typeof item.pesan === "string"
          );
          renderEntries();
          feedStatus.textContent = feedbackItems.length
            ? `Menampilkan ${feedbackItems.length} masukan terbaru.`
            : "Daftar masukan masih kosong.";
        } catch (error) {
          feedStatus.textContent = `Gagal memuat masukan: ${error.message}`;
        } finally {
          refreshButton.disabled = false;
        }
      }

      messageInput.addEventListener("input", () => {
        count.textContent = `${messageInput.value.length} / 2000`;
      });

      filterInput.addEventListener("change", renderEntries);
      refreshButton.addEventListener("click", loadFeedback);

      entriesContainer.addEventListener("click", async (event) => {
        const deleteButton = event.target.closest("[data-delete-id]");
        if (!deleteButton || !entriesContainer.contains(deleteButton)) return;

        if (!window.confirm("Yakin ingin menghapus masukan ini? Tindakan ini tidak bisa dibatalkan.")) {
          return;
        }
        if (!isSupabaseConfigured()) {
          feedStatus.textContent = "Supabase belum dikonfigurasi.";
          return;
        }

        deleteButton.disabled = true;
        feedStatus.textContent = "Menghapus masukan...";
        try {
          const url = new URL(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${TABLE_NAME}`);
          url.searchParams.set("id", `eq.${deleteButton.dataset.deleteId}`);
          url.searchParams.set("select", "id");
          const response = await fetch(url, {
            method: "DELETE",
            headers: supabaseHeaders({ Prefer: "return=representation" }),
          });
          if (!response.ok) throw await responseError(response);

          const deleted = await response.json();
          if (!Array.isArray(deleted) || deleted.length === 0) {
            throw new Error("Masukan tidak ditemukan atau tidak berhasil dihapus.");
          }

          feedbackItems = feedbackItems.filter(
            (item) => String(item.id) !== deleteButton.dataset.deleteId
          );
          renderEntries();
          feedStatus.textContent = "Masukan berhasil dihapus.";
        } catch (error) {
          feedStatus.textContent = `Gagal menghapus masukan: ${error.message}`;
          deleteButton.disabled = false;
        }
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const submission = {
          nama: usernameInput.value.trim(),
          jenis: typeInput.value,
          pesan: messageInput.value.trim(),
        };

        if (!submission.nama || !submission.pesan) {
          formStatus.textContent = "Nama pengguna dan pesan tidak boleh kosong.";
          formStatus.className = "form-status error";
          return;
        }
        if (submission.nama.length > 60 || submission.pesan.length > 2000) {
          formStatus.textContent = "Nama maksimal 60 karakter dan pesan maksimal 2000 karakter.";
          formStatus.className = "form-status error";
          return;
        }
        if (!isSupabaseConfigured()) {
          formStatus.textContent = "Supabase belum dikonfigurasi. Isi Project URL dan anon key terlebih dahulu.";
          formStatus.className = "form-status error";
          return;
        }

        submitButton.disabled = true;
        formStatus.textContent = "Mengirim masukan...";
        formStatus.className = "form-status";
        try {
          const response = await fetch(
            `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${TABLE_NAME}`,
            {
              method: "POST",
              headers: supabaseHeaders({
                "Content-Type": "application/json",
                Prefer: "return=representation",
              }),
              body: JSON.stringify(submission),
            }
          );
          if (!response.ok) throw await responseError(response);
          const inserted = await response.json();
          if (!Array.isArray(inserted) || inserted.length === 0) {
            throw new Error("Server tidak mengonfirmasi penyimpanan masukan.");
          }

          form.reset();
          count.textContent = "0 / 2000";
          formStatus.textContent = "Masukan terkirim dan akan terlihat oleh semua orang.";
          formStatus.className = "form-status success";
          await loadFeedback();
        } catch (error) {
          formStatus.textContent = `Gagal mengirim masukan: ${error.message}`;
          formStatus.className = "form-status error";
        } finally {
          submitButton.disabled = false;
        }
      });

      loadFeedback();
