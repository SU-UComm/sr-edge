import { formatCardDataFunnelback } from "../formatCardDataFunnelback";

export class funnelbackCardService {
    constructor({ FB_JSON_URL, query }) {
        this.FB_JSON_URL = FB_JSON_URL;
        this.query = query;
    }

    /**
     * validates the FB query string, this is adding futher
     * flexibility to the FB query on the content editor's side
     * allowing them to add a full FB URL (with query included)
     * or just the query itself
     *
     * @returns {string}
     */
    validateQuery() {
        const hasFullQuery = this.query.match(/https:\/\//);

        if (hasFullQuery) {
            const query = this.query.match(/(\?.*)/);

            return this.FB_JSON_URL + query[0];
        }

        return this.FB_JSON_URL + this.query;
    }

    /**
     * fetches the FB query and parses it as JSON, throwing a descriptive
     * error when the response isn't JSON (e.g. a Cloudflare challenge page)
     *
     * @returns {Promise<object>}
     */
    async fetchJson() {
        const query = this.validateQuery();

        const res = await fetch(query).catch((error) => {
            throw new Error(error);
        });

        const contentType = res.headers?.get?.("content-type") ?? "";

        if (!res.ok || (contentType && !contentType.includes("json"))) {
            throw new Error(
                `Funnelback request failed (status ${res.status}, content-type "${contentType}") for ${query}`
            );
        }

        return res.json();
    }

    /**
     * will be injected into the adapter's instance
     * to get all card data
     *
     * @returns {array}
     */
    async getCards() {
        const json = await this.fetchJson();

        return Promise.all(json.response.resultPacket.results)
            .then((data) => data.map((card) => formatCardDataFunnelback(card)))
            .catch((error) => {
                throw new Error(`Error in getCards: ${error.message}`);
        });
    }

    /**
     * will be injected into the adapter's instance
     * to get resultsSummary data
     *
     * @returns {array}
     */
    async getResultsSummary() {
        try {
            const json = await this.fetchJson();

            return json?.response?.resultPacket?.resultsSummary ?? null;
        } catch (error) {
            throw new Error(`Error in getResultsSummary: ${error.message}`);
        }
    }

    /**
     * will be injected into the adapter's instance
     * to fetch both cards and resultsSummary data.
     */
    async getResultData() {
        try {
            const [cards, resultsSummary] = await Promise.all([
                this.getCards(),
                this.getResultsSummary(),
            ]);

            return { cards, resultsSummary };
        } catch (error) {
            throw new Error(`Error in getResultData: ${error.message}`);
        }
    }
}

export default funnelbackCardService;