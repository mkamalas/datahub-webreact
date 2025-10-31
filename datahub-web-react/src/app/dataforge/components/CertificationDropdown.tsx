import React, { useMemo } from 'react';
import { message, Select, Spin, Typography } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import { useGetMultipleGlossaryTermsWithRelationsQuery } from '../../../graphql/glossaryTerm.generated';
import { GlossaryTerm } from '../../../types.generated';

interface CertificationDropdownProps {
    value?: any;
    disabled?: boolean;
    onChange?: any;
    placeholder?: string;
    glossaryTermUrns: string[];
}

export const CertificationDropdown = ({
    value,
    disabled,
    onChange,
    placeholder,
    glossaryTermUrns,
}: CertificationDropdownProps): JSX.Element => {
    
    const handleMultiSelect = (fields) => {
        onChange?.(fields);
    };

    const { data, loading, error } = useGetMultipleGlossaryTermsWithRelationsQuery({
        variables: {
            urns: glossaryTermUrns,
        },
        skip: glossaryTermUrns.length === 0,
    });

    function getData() {
        if (!data?.entities) return [];
            
        const relatedTerms: GlossaryTerm[] = [];
        
        data.entities.forEach((result) => {
            if (result && result.__typename === 'GlossaryTerm') {
                
                if (result.hasRelatedTerms?.relationships) {
                    result.hasRelatedTerms.relationships.forEach((relationship) => {
                        if (relationship.entity && relationship.entity.__typename === 'GlossaryTerm') {
                            relatedTerms.push(relationship.entity as GlossaryTerm);
                        }
                    });
                }
            }
        });
            
        const uniqueTerms = relatedTerms.filter((term, index, self) => 
            index === self.findIndex(t => t.urn === term.urn)
        );
                
        const sortedResults = uniqueTerms.sort((a, b) => 
            (a?.properties?.name || a?.urn ).localeCompare(b?.properties?.name || a?.urn)
        );

        return sortedResults.map(({ urn, properties }) => ({
            value: JSON.stringify({ urn, name: properties?.name || 'NA' }),
            label: properties?.name || urn,
        }));
    }

    useMemo(() => {
        if (!loading && error) {
            message.error(`Error fetching certification options: ${error.message}`, 5);
        }
    }, [loading, error]);

    return (
        <>
            {loading && <Typography.Paragraph>Loading options...</Typography.Paragraph>}
            {!loading && !error && (
                <Select
                    size="large"
                    className="multi-select-dropdown-large"
                    mode="multiple"
                    options={getData()}
                    value={value}
                    notFoundContent={loading ? <Spin size="small" /> : null}
                    disabled={disabled}
                    onChange={handleMultiSelect}
                    showArrow={true}
                    suffixIcon={<DownOutlined />}
                    placeholder={placeholder || "Select options..."}
                />
            )}
        </>
    );
};