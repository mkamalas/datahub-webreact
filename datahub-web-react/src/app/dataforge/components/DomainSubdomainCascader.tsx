import { Alert, Cascader, Empty, Typography } from 'antd';
import { isObject } from 'lodash';
import React, { useEffect, useState } from 'react';
import { useListDomainsWithoutEntitiesQuery } from '../../../graphql/domain.generated';
import SelectIcon from '../../../images/select-icon-light.svg';
import { EntityType } from '../../../types.generated';
import { useListDomainsWithoutEntities } from '../../domain/useListDomains';
import { ANTD_GRAY } from '../../entity/shared/constants';
import { useEnterKeyListener } from '../../shared/useEnterKeyListener';
import useEntityRegistry from '../../useEntityRegistry';

const { SHOW_CHILD } = Cascader;

type SelectedDomain = {
    displayName: string;
    type: EntityType;
    urn: string;
    parentDomains?: any | undefined | null;
};

type DomainSubdomainCascaderProps = {
    value?: any;
    disabled?: boolean;
    placeholder?: string;
    className?: string;
    onChange?: any;
};

export const DomainSubdomainCascader = ({
    value,
    disabled,
    placeholder,
    className,
    onChange,
}: DomainSubdomainCascaderProps): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    // Sub-domains which are selected
    const [selectedDomains, setSelectedDomains] = useState<SelectedDomain[]>([]);
    // Parent Domain URNs of initially selected sub-domains
    const [selectedParentDomains, setSelectedParentDomains] = useState<SelectedDomain[]>([]);
    // Value which is displayed in the cascader i.e. < Domain - Subdomain >
    const [cascaderValue, setCascaderValue] = useState<any>([]);

    // Runs on-change of the cascader
    const selectDomainFromCascader = (domains: any) => {
        // domains is the source of truth and is the current selected domains
        let updatedDomains: any = [];
        // Iterate over the selected domains
        domains.forEach((selects) => {
            // selects[0] is the parent domain and selects[1] is the sub-domain
            const domain = selects[1];
            // If the selected subdomain does not exist or has no parent domain, return
            if (!domain || domain?.parentDomains?.count < 1) {
                return;
            }
            // Add the selected domain to the updatedDomains
            updatedDomains = [
                ...updatedDomains,
                {
                    displayName: domain?.domain?.parentDomains?.domains[0]?.properties?.name
                        .concat(' - ')
                        .concat(domain?.domain?.properties?.name),
                    type: EntityType.Domain,
                    urn: domain?.urn,
                    parentDomains: domain?.domain?.parentDomains,
                },
            ];
        });
        // Set the selected domains
        setSelectedDomains([...updatedDomains]);
        onChange?.(JSON.stringify([...updatedDomains]));
    };

    const { refetch } = useListDomainsWithoutEntitiesQuery({
        skip: true, // don't fetch initially
        variables: {
            input: {
                start: 0,
                count: 1000, // don't paginate the home page, get all root level domains
                parentDomain: '',
            },
        },
        fetchPolicy: 'network-only', // always use network request first to populate cache
        nextFetchPolicy: 'cache-first', // then use cache after that so we can manipulate it
    });

    // Forms the cascader value
    const formCascaderValue = (domain, isLeaf = false) => {
        return {
            value: domain?.properties?.name,
            label: domain?.properties?.name,
            isLeaf,
            urn: domain?.urn,
            domain,
            key: domain?.urn,
            children: domain?.children,
        };
    };

    // Creates the options for the cascader by fetching the children of the parent domain
    const createOptions = async (domains, isLeaf = false) => {
        if (!domains || domains?.length < 1) return [];
        return Promise.all(
            domains?.map(async (domain) => {
                // Make domain mutable
                const currentDomain = JSON.parse(JSON.stringify(domain));
                delete currentDomain?.children;
                // Fetch the children of the parent domain which is not leaf and if it is selected
                if (!isLeaf && selectedParentDomains.includes(currentDomain?.urn)) {
                    const subDomain = await refetch({
                        input: {
                            parentDomain: currentDomain?.urn,
                            count: 1000,
                            start: 0,
                        },
                    });
                    const sortedSubdomains = sortDomainsAlphabetically(subDomain?.data?.listDomains?.domains);
                    currentDomain.children = (await createOptions(sortedSubdomains, true)) || [];
                }
                return formCascaderValue(currentDomain, isLeaf);
            }),
        );
    };

    // Handle the Enter press
    useEnterKeyListener({
        querySelectorToExecuteClick: '#setDomainButton',
    });

    // Fetch the parent domains in sorted order
    const { sortedDomains, error, loading, data } = useListDomainsWithoutEntities({});
    // If no domains are found, set noDomainsFound to true
    const noDomainsFound: boolean = !sortedDomains || sortedDomains.length === 0;

    // Options for the cascader (Will hold the parent domains and their children)
    const [options, setOptions] = useState<any>([]);

    useEffect(() => {
        const isObj = isObject(value);
        const selectedVal = value && isObj ? value : value && JSON.parse(value);
        // Store all unique parent domain urns of the initially selected sub-domains
        const selectedParentDomainsLocal: any = [];
        setSelectedDomains(
            selectedVal != null
                ? selectedVal.map((obj) => {
                      const parentDomainUrn = !isObj
                          ? obj?.parentDomains?.domains[0]?.urn || ''
                          : JSON.parse(obj)?.parentDomains?.domains[0]?.urn || '';
                      if (!selectedParentDomainsLocal.includes(parentDomainUrn)) {
                          selectedParentDomainsLocal.push(parentDomainUrn);
                      }
                      return {
                          displayName: !isObj ? obj?.displayName || '' : JSON.parse(obj)?.displayName || '',
                          type: EntityType.Domain,
                          urn: !isObj ? obj?.urn || '' : JSON.parse(obj)?.urn || '',
                          parentDomains: !isObj ? obj?.parentDomains || '' : JSON.parse(obj)?.parentDomains || '',
                      };
                  })
                : [],
        );
        // Only the sub-domains for these domains (which are already present in input) needs to be fetched now, rest will be fetched on demand
        setSelectedParentDomains(selectedParentDomainsLocal);
    }, [value]);

    useEffect(() => {
        // Fetch the initial parent domains and set the options
        const fetchInitialParentDomains = async () => {
            const initialOptions = await createOptions(sortedDomains, false);
            setOptions(initialOptions);
        };
        fetchInitialParentDomains();
    }, [selectedParentDomains, data]);

    // Function to sort the domains alphabetically
    const sortDomainsAlphabetically = (domains: any) => {
        if (!domains) return domains;
        return [...domains].sort((a, b) => {
            const nameA = entityRegistry.getDisplayName(EntityType.Domain, a) || '';
            const nameB = entityRegistry.getDisplayName(EntityType.Domain, b) || '';
            return nameA.localeCompare(nameB);
        });
    };

    // Function which loads the children for remaining parent domains
    const loadData = (selectedOptions: any[]) => {
        const targetOption = selectedOptions[selectedOptions.length - 1];
        // If targetOption?.urn's children are already loaded, return
        // or else fetch and populate children i.e. sub-domains
        const domainIndex = options?.findIndex((obj) => obj.urn === targetOption?.urn);
        if (
            domainIndex !== -1 &&
            (!options[domainIndex]?.children ||
                !options[domainIndex]?.children?.length ||
                options[domainIndex]?.children?.length < 1)
        ) {
            refetch({
                input: {
                    parentDomain: targetOption.urn,
                    count: 1000,
                    start: 0,
                },
            }).then(async (res) => {
                const domains = sortDomainsAlphabetically(res?.data?.listDomains?.domains);
                const children = (await createOptions(domains, true)) || [];
                options[domainIndex] = {
                    ...options[domainIndex],
                    children,
                };
                setOptions([...options]);
            });
        }
    };

    useEffect(() => {
        // Set the cascader value
        setCascaderValue(
            selectedDomains?.map((domain) => {
                return domain?.displayName.split(' - ');
            }),
        );
    }, [selectedDomains]);

    // Runs on-change of the cascader
    const onCascaderChange = (value: any, selectedOptions: any) => {
        selectDomainFromCascader(selectedOptions);
    };

    // Display render for the cascader < Domain - Subdomain >
    const displayRender = (label: any) => {
        return label.join(' - ');
    };

    return (
        <>
            {error && <Alert message="Loading Domains failed." showIcon type="error" />}
            {noDomainsFound && (
                <Empty
                    description="No Domains Found"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    style={{ color: ANTD_GRAY[7] }}
                />
            )}
            {loading && <Typography.Paragraph>loading...</Typography.Paragraph>}
            <div>
                <Cascader
                    style={{ width: '40%' }}
                    options={options}
                    onChange={onCascaderChange}
                    expandTrigger="hover"
                    multiple
                    placeholder={placeholder || 'Select Domain Subdomain'}
                    maxTagCount={200}
                    showCheckedStrategy={SHOW_CHILD}
                    loadData={loadData}
                    showArrow={true || <img src={SelectIcon} alt="select" />}
                    className={className || 'padu'}
                    defaultOpen={false}
                    showSearch={false}
                    displayRender={displayRender}
                    disabled={disabled}
                    notFoundContent={
                        <Empty
                            description="No Domains Found"
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            style={{ color: ANTD_GRAY[7] }}
                        />
                    }
                    value={cascaderValue}
                    defaultValue={cascaderValue}
                />
            </div>
        </>
    );
};
