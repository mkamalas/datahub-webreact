import { useEffect, useState } from "react";
import { useGetEntitiesOptimizedQuery } from "../../../../../../graphql/hcpDataCatalog.generated";
import { Dataset } from "../../../../../../types.generated";
import { capitalizeFirstLetterOnly } from "../../../../../shared/textUtil";

function getDsNameFromUrn(datasetUrn: string) {
    let result = '';
    const [, name] = datasetUrn.split(',');
    if (name !== undefined) {
        result = name;
    }
    return result;
}

export function useGetDatasets(
    selectedModality: any,  
    instanceMap: Map<string, any[]>,
    setInstanceMap: (instanceMap: Map<string, any[]>) => void,
    // defaultPlatform?: string,
    // defaultInstance?: string,
    // defaultPlatformUrn?: string,
    // defaultInstanceUrn?: string,
    excludeDeletedDatasets?: boolean,
    ) {
    const [allDatasets, setallDatasets] = useState<any>(null);
    const [datasetUrns, setDatasetUrns] = useState([] as string[]);
    const [batchNumber, setBatchNumber] = useState(0);
    const [sortedUrns, setSortedUrns] = useState([] as string[]);
    const selectedModalityObj = JSON.parse(selectedModality);
    const [consolidatedData, setConsolidatedData] = useState(instanceMap.get(selectedModalityObj?.instance) || [] as any[]);
    // const [instanceMap, setInstanceMap] = useState<Map<string, any[]>>(new Map());
    // const [tableLoading, setTableLoading] = useState(false);
    const pageSize = 10;
    const batches = Math.ceil(sortedUrns?.length / pageSize);
    const { loading: loadingDS, error: errorDS, data: dataDS } = useGetEntitiesOptimizedQuery({
        variables: {
            urns: datasetUrns,
        },
        skip: !datasetUrns,
    });
    function isSubscriptionEnabledForPlatformInstance(platformInstance) {
        if (platformInstance?.properties?.enableSubscription) {
            return platformInstance?.properties?.enableSubscription;
        }
        return false;
    }

    const getModalityDatasets = (instanceMap, selectedModality) => {
        const selectedModalityObj = JSON.parse(selectedModality);
        return instanceMap?.get(selectedModalityObj?.instance) || [];
    }
    
    const getInstanceFromDataset = (datasetUrn) => {
        const selectedModalityObj = JSON.parse(selectedModality);
        const instance = datasetUrn.substring(datasetUrn.indexOf(',') + 1, datasetUrn.indexOf('.')).trim();
       // if the instance of dataset is not the same as the selected modality, use the selected modality
       // to keep consistent with the dropdown options
        if (instance.toUpperCase() != selectedModalityObj?.instance.toUpperCase()){
            return selectedModalityObj?.instance;
        }
        return instance;
    }
    const getDatasets = (datasetMap, datasetUrns) => {
        const requestDatasets: any[] = [];
        datasetUrns?.forEach((dsUrn) => {
            const ds = datasetMap.get(dsUrn);
            const datasets = {
                urn: ds?.urn || '',
                displayName: ds?.editableProperties?.name || ds?.properties?.name || ds?.name || '',
                technicalName: ds?.properties?.name || getDsNameFromUrn(ds?.urn),
                environment: ds?.origin || '',
                platformUrn: ds?.platform?.urn || '',
                instanceUrn: ds?.dataPlatformInstance?.urn || '',
                platform: ds?.platform.properties?.displayName || ds?.platform?.name || '',
                platformLogo: ds?.platform?.properties?.logoUrl || '',
                platformName: ds?.platform?.properties?.displayName || capitalizeFirstLetterOnly(ds?.platform?.name) || '',
                isSubscriptionEnabled: isSubscriptionEnabledForPlatformInstance(ds?.platformInstance),
                instance: !ds?.exists
                    ? getInstanceFromDataset(ds?.urn)
                    : ds?.dataPlatformInstance?.instanceId ||
                      ds?.platform.properties?.displayName ||
                      ds?.platform?.name ||
                      '',
                modality: (ds?.platform.properties?.displayName || ds?.platform?.name || '')
                    .concat(' - ')
                    .concat(
                        ds?.dataPlatformInstance?.instanceId ||
                            ds?.platform.properties?.displayName ||
                            ds?.platform?.name ||
                            '',
                    ),
                removed: ds?.status?.removed,
                exists: ds?.exists,
            };
            requestDatasets.push(datasets);
        });
        return requestDatasets;
    };

    useEffect(() => {
        setBatchNumber(0)
    }, [selectedModality, batches])

    useEffect(() => {
        const selectedModalityObj = JSON.parse(selectedModality);
        const instanceMapLength = Array.from((instanceMap || []).values()).reduce((sum, val) => sum + val.length, 0);
        const instanceDataExists = instanceMapLength > 0 && instanceMap.has(selectedModalityObj?.instance);
        if (!instanceDataExists) {
            const allDatasetUrns = selectedModalityObj?.datasets;
            const newSortedUrns = allDatasetUrns?.sort();
            setSortedUrns(newSortedUrns);
            const newDatasetUrns = newSortedUrns?.slice(batchNumber * pageSize, (batchNumber + 1) * pageSize) || [];
            setDatasetUrns(newDatasetUrns);
        }
    }, [selectedModality, batchNumber]);

    useEffect(() => {
        if (batchNumber === batches) {
            const newInstanceMap = consolidatedData.reduce(
                (map, item) => map.set(item.instance, (map.get(item.instance) || []).concat({ ...item })),
                new Map(),
            );
            const instanceDatasets = getModalityDatasets(newInstanceMap, selectedModality);
            setInstanceMap(newInstanceMap);
            setallDatasets(instanceDatasets);
        }
    }, [consolidatedData, batchNumber]);

    useEffect(() => {
        const instanceDatasets = getModalityDatasets(instanceMap, selectedModality);
        setallDatasets(instanceDatasets);
    }, [selectedModality, instanceMap]);


    useEffect(() => {
        if (!loadingDS && !errorDS && dataDS?.entities) {
            if (batchNumber < batches) {
                const datasets = getDatasets(
                    new Map(dataDS?.entities?.map((entity) => [entity?.urn || '', entity as Dataset]) || []),
                    datasetUrns,
                );
                setBatchNumber(batchNumber + 1);
                setConsolidatedData([...consolidatedData, ...datasets]);
            }
        }
    }, [loadingDS, errorDS, dataDS]); 
    

    return{ 
        allDatasets,
        instanceMap,
        batchNumber,
        batches,
    };      

}