/* eslint-disable no-console */
import {
    ApolloClient,
    ApolloLink,
    InMemoryCache,
    NormalizedCacheObject,
    Observable,
} from '@apollo/client';
import { GraphApolloLink } from '@graphprotocol/client-apollo';

// Production clients
import * as GraphClientArbitrumOne from '../graphclients/arbitrum-one/.graphclient';
// import * as GraphClientArbitrumSepolia from '../graphclients/arbitrum-sepolia/.graphclient';
import * as GraphClientFilecoinMainnet from '../graphclients/filecoin-mainnet/.graphclient';
import * as GraphClientMainnet from '../graphclients/mainnet/.graphclient';
import * as GraphClientSepolia from '../graphclients/sepolia/.graphclient';
// Staging clients
// import * as GraphClientStgArb from '../graphclients/staging-arb/.graphclient';
import * as GraphClientStg from '../graphclients/staging/.graphclient';
// Development clients
// import * as GraphClientDevArb from '../graphclients/development-arb/.graphclient';
import * as GraphClientDev from '../graphclients/development/.graphclient';

const environments = ['development', 'staging', 'production'] as const;
type Environments = (typeof environments)[number];

type GraphClient = ConstructorParameters<typeof GraphApolloLink>[0];

const graphClients: Record<
    Environments,
    Partial<Record<string, GraphClient>>
> = {
    development: {
        sepolia: GraphClientDev,
        // 'arbitrum-sepolia': GraphClientDevArb,
    },
    staging: {
        sepolia: GraphClientStg,
        // 'arbitrum-sepolia': GraphClientStgArb,
    },
    production: {
        mainnet: GraphClientMainnet,
        sepolia: GraphClientSepolia,
        'arbitrum-one': GraphClientArbitrumOne,
        // 'arbitrum-sepolia': GraphClientArbitrumSepolia,
        'filecoin-mainnet': GraphClientFilecoinMainnet,
    },
};

const getEnvironment = (): Environments => {
    switch (process.env.SF_ENV) {
        case 'development':
        case 'staging':
            return process.env.SF_ENV;
        default:
            return 'production';
    }
};

export const isGraphSupportedNetwork = (network: string): boolean =>
    graphClients[getEnvironment()][network] !== undefined;

const getGraphClient = (network: string) => {
    const sfEnv = getEnvironment();
    const GraphClient = graphClients[sfEnv][network];

    if (GraphClient) {
        console.info(
            `You are connecting the ${network} data of the Secured Finance ${sfEnv} environment`
        );
    } else {
        console.warn(
            `${network} is not a supported network in the Secured Finance ${sfEnv} environment.`
        );
    }

    return GraphClient;
};

const createUnsupportedNetworkLink = (network: string) =>
    new ApolloLink(
        () =>
            new Observable(observer =>
                observer.error(
                    new Error(
                        `Subgraph is not available for network: ${network}`
                    )
                )
            )
    );

export interface GraphApolloClientOption {
    network: string;
    cache?: InMemoryCache;
}

export class GraphApolloClient extends ApolloClient<NormalizedCacheObject> {
    constructor({ network, cache }: GraphApolloClientOption) {
        const GraphClient = getGraphClient(network);

        super({
            link: GraphClient
                ? new GraphApolloLink(GraphClient)
                : createUnsupportedNetworkLink(network),
            cache: cache || new InMemoryCache(),
        });
    }
}
